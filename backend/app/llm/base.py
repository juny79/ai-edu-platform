from abc import ABC, abstractmethod
from typing import List, Dict, Any, AsyncGenerator
import httpx

class LLMUnavailableError(Exception):
    """모델 서버에서 답변을 받지 못했을 때 발생합니다. 메시지는 사용자에게 표시됩니다."""

class BaseLLMClient(ABC):
    """
    모든 하드웨어 티어(로컬 Qwen 7B, 고성능 DGX 서버, 외부 API)가
    공통으로 구현해야 하는 인터페이스입니다.
    """
    
    @staticmethod
    async def _request_completion(
        url: str, payload: Dict[str, Any], timeout: float, headers: Dict[str, str] = None
    ) -> str:
        """OpenAI 호환 chat/completions를 호출하고, 답변을 받지 못하면 LLMUnavailableError를 발생시킵니다."""
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.post(url, headers=headers, json=payload)
        except httpx.TimeoutException:
            raise LLMUnavailableError("AI 모델 응답 시간이 초과되었습니다. 잠시 후 다시 시도해주세요.")
        except httpx.HTTPError:
            raise LLMUnavailableError("AI 모델 서버에 연결할 수 없습니다. 모델 서버가 켜져 있는지 확인해주세요.")

        if response.status_code != 200:
            raise LLMUnavailableError(f"AI 모델 서버가 오류를 반환했습니다. (HTTP {response.status_code})")
        try:
            answer = response.json()["choices"][0]["message"]["content"]
        except (ValueError, KeyError, IndexError, TypeError):
            answer = None
        if not answer:
            raise LLMUnavailableError("AI 모델이 답변을 생성하지 못했습니다. 다시 시도해주세요.")
        return answer

    @abstractmethod
    async def generate_response(self, messages: List[Dict[str, str]], **kwargs) -> str:
        """단일 텍스트 완성 답변 생성"""
        pass
    
    @abstractmethod
    async def generate_stream(self, messages: List[Dict[str, str]], **kwargs) -> AsyncGenerator[str, None]:
        """실시간 토큰 스트리밍 생성"""
        pass

    @abstractmethod
    def get_model_info(self) -> Dict[str, Any]:
        """현재 가동 중인 모델 및 하드웨어 사양 정보 반환"""
        pass
