import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

from app.config import settings
from app.llm.base import LLMUnavailableError
from app.llm.factory import LLMFactory
from app.supervisor.evaluator import SupervisorAuditor
from app.rag.retriever import BlogRetriever
from app.rag.vector_store import vector_store

app = FastAPI(
    title="Blog-based AI Education Platform with Upstage Supervisor",
    version="1.0.0"
)

# CORS 설정
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

auditor = SupervisorAuditor()

# 시작 시 블로그 글 초기 인덱싱
@app.on_event("startup")
async def startup_event():
    vector_store.ingest_posts_from_directory(settings.POSTS_DIR)

class ChatRequest(BaseModel):
    query: str
    tier_override: Optional[str] = None

class TierChangeRequest(BaseModel):
    tier: str

@app.get("/api/health")
async def health_check():
    client = LLMFactory.get_client()
    return {
        "status": "healthy",
        "current_hardware_tier": LLMFactory.get_current_tier(),
        "model_spec": client.get_model_info(),
        "indexed_documents_count": len(vector_store.documents)
    }

@app.post("/api/hardware/tier")
async def change_hardware_tier(req: TierChangeRequest):
    success = LLMFactory.set_tier(req.tier)
    if not success:
        raise HTTPException(status_code=400, detail="Invalid tier. Choose from: local_7b, mid_gpu, dgx_spark, api_fallback")
    client = LLMFactory.get_client()
    return {
        "message": f"Successfully switched to {req.tier}",
        "active_model": client.get_model_info()
    }

@app.get("/api/posts")
async def list_posts():
    posts_dir = settings.POSTS_DIR
    if not os.path.exists(posts_dir):
        return []
    
    post_list = []
    for fname in os.listdir(posts_dir):
        if fname.endswith(".md"):
            fpath = os.path.join(posts_dir, fname)
            with open(fpath, "r", encoding="utf-8") as f:
                content = f.read()
            post_list.append({
                "filename": fname,
                "title": fname.replace(".md", "").replace("_", " ").title(),
                "content": content
            })
    return post_list

@app.post("/api/chat")
async def chat_with_tutor(req: ChatRequest):
    # 1. RAG 지식 검색
    retrieval_data = BlogRetriever.retrieve_context_with_citations(req.query, top_k=3)
    context_str = retrieval_data["context_str"]
    citations = retrieval_data["citations"]

    # 2. 하드웨어 설정에 맞는 LLM 클라이언트 획득
    llm_client = LLMFactory.get_client(req.tier_override)
    
    # 3. 프롬프트 구성 (크리에이터의 블로그 내용에 기반하도록 유도)
    system_prompt = (
        "당신은 블로그 크리에이터의 지식을 기반으로 학습자를 지도하는 전문 AI 튜터입니다.\n"
        "아래 제공된 [블로그 컨텍스트] 내용만을 엄격히 참고하여 친절하고 논리적으로 답변하세요.\n"
        "컨텍스트에 없는 내용은 솔직하게 크리에이터의 글에 없다고 명시하세요.\n\n"
        f"[블로그 컨텍스트]:\n{context_str}"
    )
    
    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": req.query}
    ]

    # 4. LLM 답변 생성
    try:
        tutor_draft_answer = await llm_client.generate_response(messages)
    except LLMUnavailableError as e:
        raise HTTPException(status_code=503, detail=str(e))

    # 5. Upstage Supervisor Agent 검증 (블로그 원문 근거 확인)
    audit_result = await auditor.audit_tutor_response(
        retrieved_contexts=retrieval_data["raw_chunks"],
        tutor_draft_answer=tutor_draft_answer
    )

    return {
        "answer": audit_result["final_answer"],
        "citations": citations,
        "supervisor_audit": audit_result["supervisor_verdict"],
        "hardware_tier_used": llm_client.get_model_info()
    }

@app.post("/api/ingest")
async def trigger_ingestion():
    vector_store.ingest_posts_from_directory(settings.POSTS_DIR)
    return {
        "status": "success",
        "message": f"Successfully re-indexed {len(vector_store.documents)} chunks."
    }

# 프론트엔드 정적 파일 마운트 (존재 시)
frontend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../frontend"))
if os.path.exists(frontend_dir):
    app.mount("/", StaticFiles(directory=frontend_dir, html=True), name="frontend")
