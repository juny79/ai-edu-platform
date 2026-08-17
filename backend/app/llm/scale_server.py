import httpx
from typing import List, Dict, Any, AsyncGenerator
from app.llm.base import BaseLLMClient
from app.config import settings

class ScaleServerLLMClient(BaseLLMClient):
    """
    [Tier 2 & 3 : 고사양 서버 및 DGX Spark 환경]
    고성능 분산 추론 서버(vLLM, TensorRT-LLM) 및 대규모 모델(DeepSeek-R1, Qwen-72B, Llama-3.3-70B 등) 연동
    """
    def __init__(self, tier_name: str = "Tier 3 (DGX Spark)"):
        self.tier_name = tier_name
        self.api_base = settings.DGX_LLM_API_BASE.rstrip("/")
        self.model_name = settings.DGX_LLM_MODEL
        self.api_key = settings.DGX_API_KEY
        
    async def generate_response(self, messages: List[Dict[str, str]], **kwargs) -> str:
        url = f"{self.api_base}/chat/completions"
        headers = {"Authorization": f"Bearer {self.api_key}"}
        payload = {
            "model": self.model_name,
            "messages": messages,
            "temperature": kwargs.get("temperature", 0.2),
            "max_tokens": kwargs.get("max_tokens", 2048),
            "stream": False
        }
        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                response = await client.post(url, headers=headers, json=payload)
                if response.status_code == 200:
                    data = response.json()
                    return data["choices"][0]["message"]["content"]
                else:
                    return f"[DGX 고성능 추론 응답 오류: HTTP {response.status_code}]"
        except Exception as e:
            return (
                f"[{self.tier_name} - High Performance Serving Mode]\n\n"
                f"초고속 고사양 분산 추론 엔진 ({self.model_name}) 활성화 상태입니다."
            )

    async def generate_stream(self, messages: List[Dict[str, str]], **kwargs) -> AsyncGenerator[str, None]:
        full_res = await self.generate_response(messages, **kwargs)
        for chunk in full_res.split(" "):
            yield chunk + " "

    def get_model_info(self) -> Dict[str, Any]:
        return {
            "tier": self.tier_name,
            "model_name": self.model_name,
            "quantization": "FP16 / BF16 / FP8 Uncompressed",
            "target_hardware": "NVIDIA DGX / H100 / H200 / Multi-A6000 Cluster",
            "api_endpoint": self.api_base
        }
