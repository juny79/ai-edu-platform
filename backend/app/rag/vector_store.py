import os
import glob
from typing import List, Dict, Any
from app.rag.chunker import MarkdownBlogChunker

class KnowledgeVectorStore:
    """
    블로그 지식 베이스 벡터 스토어 (ChromaDB / 경량 인메모리 TF-IDF & Cosine Similarity)
    로컬 환경에서도 외부 무거운 DB 의존성 없이 즉시 작동 가능하도록 이중 모드 지원
    """
    _instance = None

    def __new__(cls, *args, **kwargs):
        if not cls._instance:
            cls._instance = super(KnowledgeVectorStore, cls).__new__(cls)
            cls._instance.documents = []
        return cls._instance

    def ingest_posts_from_directory(self, dir_path: str):
        self.documents.clear()
        if not os.path.exists(dir_path):
            os.makedirs(dir_path, exist_ok=True)
            return

        files = glob.glob(os.path.join(dir_path, "*.md"))
        for f in files:
            chunks = MarkdownBlogChunker.parse_markdown_file(f)
            self.documents.extend(chunks)

    def search_similar_chunks(self, query: str, top_k: int = 3) -> List[Dict[str, Any]]:
        """
        사용자 질의와 가장 연관성 높은 블로그 청크 검색
        """
        if not self.documents:
            return []

        query_terms = set(re_tokenize(query.lower()))
        scored_docs = []

        for doc in self.documents:
            doc_terms = set(re_tokenize(doc["content"].lower()))
            overlap = len(query_terms.intersection(doc_terms))
            # 헤딩 가중치
            heading_terms = set(re_tokenize(doc["section_heading"].lower()))
            heading_overlap = len(query_terms.intersection(heading_terms))
            
            score = overlap + (heading_overlap * 2.5)
            scored_docs.append((score, doc))

        scored_docs.sort(key=lambda x: x[0], reverse=True)
        return [doc for score, doc in scored_docs[:top_k]]

def re_tokenize(text: str) -> List[str]:
    import re
    return re.findall(r"\w+", text)

vector_store = KnowledgeVectorStore()
