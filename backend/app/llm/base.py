from abc import ABC, abstractmethod
from typing import List, Dict, Any, AsyncGenerator

class BaseLLMClient(ABC):
    """
    모든 하드웨어 티어(로컬 Qwen 7B, 고성능 DGX 서버, 외부 API)가
    공통으로 구현해야 하는 인터페이스입니다.
    """
    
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
