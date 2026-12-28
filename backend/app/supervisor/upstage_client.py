import httpx
from typing import Dict, Any, Optional
from app.config import settings

VERDICTS = ("grounded", "notGrounded", "notSure")

class UpstageSupervisorClient:
    """
    Upstage Groundedness Check로 답변이 블로그 원문에 근거하는지 검증합니다.
    https://console.upstage.ai/docs/capabilities/groundedness-check
    """
    def __init__(self, api_key: str = None):
        self.api_key = api_key or settings.UPSTAGE_API_KEY
        self.base_url = settings.UPSTAGE_BASE_URL.rstrip("/")

    async def verify_groundedness(self, context: str, answer: str) -> Dict[str, Any]:
        """
        passed는 근거가 확인되면 True, 아니면 False, 검증 자체를 하지 못했으면 None입니다.
        """
        if not self.api_key or self.api_key == "your_upstage_api_key_here":
            return self._unverified("UPSTAGE_API_KEY가 설정되지 않았습니다.")

        payload = {
            "model": "groundedness-check",
            "messages": [
                {"role": "user", "content": context},
                {"role": "assistant", "content": answer}
            ]
        }
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                resp = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers={"Authorization": f"Bearer {self.api_key}"},
                    json=payload
                )
        except httpx.HTTPError as e:
            return self._unverified(f"Upstage API에 연결하지 못했습니다. ({type(e).__name__})")

        if resp.status_code != 200:
            return self._unverified(f"Upstage API가 오류를 반환했습니다. (HTTP {resp.status_code})")

        try:
            verdict = resp.json()["choices"][0]["message"]["content"].strip()
        except (ValueError, KeyError, IndexError, TypeError, AttributeError):
            verdict = None
        if verdict not in VERDICTS:
            return self._unverified("Upstage API의 응답을 해석하지 못했습니다.")

        return {"verdict": verdict, "passed": verdict == "grounded", "reason": None}

    @staticmethod
    def _unverified(reason: str) -> Dict[str, Optional[Any]]:
        return {"verdict": "unverified", "passed": None, "reason": reason}
