from typing import Dict, Any, List
from app.supervisor.upstage_client import UpstageSupervisorClient

class SupervisorAuditor:
    """
    플랫폼 전체의 AI 튜터링 품질을 관리감독하는 중앙 에이전트
    """
    def __init__(self):
        self.upstage = UpstageSupervisorClient()

    async def audit_tutor_response(
        self,
        retrieved_contexts: List[Dict[str, Any]],
        tutor_draft_answer: str
    ) -> Dict[str, Any]:
        """
        튜터의 초안 답변이 검색된 블로그 컨텍스트에 근거하는지 검증
        """
        context_text = "\n\n".join([c.get("content", "") for c in retrieved_contexts])

        groundedness_result = await self.upstage.verify_groundedness(
            context=context_text,
            answer=tutor_draft_answer
        )

        final_answer = tutor_draft_answer
        warning_message = None

        if groundedness_result["passed"] is None:
            status = "UNVERIFIED"
            warning_message = f"이 답변은 검증되지 않았습니다. {groundedness_result['reason']}"
        elif groundedness_result["passed"]:
            status = "APPROVED"
        else:
            # 할루시네이션 의심 시 안전 제어
            status = "FLAGGED_WITH_WARNING"
            warning_message = (
                "원본 블로그 문서에서 직접적인 근거를 확인하기 어렵습니다. "
                "크리에이터의 공식 포스팅 링크를 참조해주세요."
            )
            final_answer = f"{tutor_draft_answer}\n\n⚠️ 감독관 알림: {warning_message}"

        return {
            "final_answer": final_answer,
            "supervisor_verdict": {
                "status": status,
                "groundedness": groundedness_result,
                "warning": warning_message
            }
        }
