from typing import List, Dict, Any, AsyncGenerator
from app.llm.base import BaseLLMClient
from app.config import settings

class LocalQwenClient(BaseLLMClient):
    """
    [Tier 1 : 로컬 PC 환경]
    4비트 양자화된 Qwen2.5-7B-Instruct (Ollama 또는 Local vLLM/Llama.cpp) 연동 클라이언트
    """
    def __init__(self):
        self.api_base = settings.LOCAL_LLM_API_BASE.rstrip("/")
        self.model_name = settings.LOCAL_LLM_MODEL
        
    async def generate_response(self, messages: List[Dict[str, str]], **kwargs) -> str:
        url = f"{self.api_base}/chat/completions"
        payload = {
            "model": self.model_name,
            "messages": messages,
            "temperature": kwargs.get("temperature", 0.3),
            "max_tokens": kwargs.get("max_tokens", 1024),
            "stream": False
        }
        return await self._request_completion(url, payload, timeout=60.0)

    async def generate_stream(self, messages: List[Dict[str, str]], **kwargs) -> AsyncGenerator[str, None]:
        full_res = await self.generate_response(messages, **kwargs)
        for chunk in full_res.split(" "):
            yield chunk + " "

    def get_model_info(self) -> Dict[str, Any]:
        return {
            "tier": "Tier 1 (Local PC)",
            "model_name": self.model_name,
            "quantization": "4-bit (GPTQ/GGUF/AWQ)",
            "target_hardware": "Consumer GPU (VRAM 8~16GB)",
            "api_endpoint": self.api_base
        }
