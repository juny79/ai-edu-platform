from app.config import settings
from app.llm.base import BaseLLMClient
from app.llm.local_qwen import LocalQwenClient
from app.llm.scale_server import ScaleServerLLMClient

class LLMFactory:
    """
    하드웨어 설정에 따라 적절한 LLM 클라이언트를 생성하는 팩토리 클래스
    """
    _current_tier = settings.HARDWARE_TIER

    @classmethod
    def get_client(cls, tier_override: str = None) -> BaseLLMClient:
        tier = tier_override or cls._current_tier
        
        if tier == "local_7b":
            return LocalQwenClient()
        elif tier == "mid_gpu":
            return ScaleServerLLMClient(tier_name="Tier 2 (GPU Server / Mid-scale)")
        elif tier == "dgx_spark":
            return ScaleServerLLMClient(tier_name="Tier 3 (DGX Spark / Cluster)")
        else:
            # 기본값으로 로컬 Qwen 클라이언트 반환
            return LocalQwenClient()

    @classmethod
    def set_tier(cls, new_tier: str):
        if new_tier in ["local_7b", "mid_gpu", "dgx_spark", "api_fallback"]:
            cls._current_tier = new_tier
            return True
        return False

    @classmethod
    def get_current_tier(cls) -> str:
        return cls._current_tier
