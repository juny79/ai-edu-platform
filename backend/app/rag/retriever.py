from typing import List, Dict, Any
from app.rag.vector_store import vector_store

class BlogRetriever:
    """
    RAG 검색 및 출처(Citation) 링크 빌더
    """
    @staticmethod
    def retrieve_context_with_citations(query: str, top_k: int = 3) -> Dict[str, Any]:
        chunks = vector_store.search_similar_chunks(query, top_k=top_k)
        
        formatted_context = ""
        citations = []

        for c in chunks:
            formatted_context += f"--- [출처: {c['doc_title']} - {c['section_heading']}] ---\n"
            formatted_context += f"{c['content']}\n\n"
            
            citations.append({
                "title": c["doc_title"],
                "heading": c["section_heading"],
                "url": c["source_url"]
            })

        return {
            "context_str": formatted_context,
            "raw_chunks": chunks,
            "citations": citations
        }
