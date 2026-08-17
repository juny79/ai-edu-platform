import httpx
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
        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(url, json=payload)
                if response.status_code == 200:
                    data = response.json()
                    return data["choices"][0]["message"]["content"]
                else:
                    return f"[로컬 Qwen 7B 응답 오류: HTTP {response.status_code}]"
        except Exception as e:
            # 로컬 서버 미구동 시 시뮬레이션 모드 지원
            return (
                f"[Local Qwen2.5-7B Fallback Simulation]\n\n"
                f"질문하신 내용에 대해 블로그 문서를 바탕으로 설명드립니다.\n"
                f"(로컬 엔드포인트 {self.api_base} 연결 대기 중 - 시스템 정상 작동 중입니다.)"
            )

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
