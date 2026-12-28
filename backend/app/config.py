from pathlib import Path
from pydantic_settings import BaseSettings
from typing import Literal

# 실행 위치와 무관하게 저장소 루트를 기준으로 경로를 잡습니다.
PROJECT_ROOT = Path(__file__).resolve().parents[2]

class Settings(BaseSettings):
    APP_NAME: str = "AI Education Platform"
    ENV: str = "development"
    
    # Hardware Tier Selection:
    # - local_7b: 로컬 4비트 Qwen2.5-7B (Ollama / Local API)
    # - mid_gpu: 24-48GB VRAM (Qwen 32B/72B-AWQ, Llama 70B)
    # - dgx_spark: 엔터프라이즈 DGX Spark / 고성능 클러스터 (DeepSeek, Solar Pro On-prem)
    # - api_fallback: 클라우드 API (Upstage Solar Pro 등)
    HARDWARE_TIER: Literal["local_7b", "mid_gpu", "dgx_spark", "api_fallback"] = "local_7b"
    
    # Local LLM (Tier 1)
    LOCAL_LLM_API_BASE: str = "http://localhost:11434/v1"
    LOCAL_LLM_MODEL: str = "qwen2.5:7b-instruct-q4_K_M"
    
    # Scale / DGX Server (Tier 2 & 3)
    DGX_LLM_API_BASE: str = "http://dgx-server.local:8000/v1"
    DGX_LLM_MODEL: str = "deepseek-ai/DeepSeek-R1-Distill-Qwen-32B"
    DGX_API_KEY: str = "default_token"
    
    # Upstage API (Supervisor & Evaluator Agent)
    UPSTAGE_API_KEY: str = ""
    UPSTAGE_BASE_URL: str = "https://api.upstage.ai/v1/solar"
    UPSTAGE_GROUNDEDNESS_THRESHOLD: float = 0.75
    
    # Storage & Posts
    POSTS_DIR: str = str(PROJECT_ROOT / "content" / "posts")
    VECTOR_DB_DIR: str = str(PROJECT_ROOT / "data" / "chroma")

    class Config:
        env_file = PROJECT_ROOT / ".env"
        extra = "ignore"

settings = Settings()
