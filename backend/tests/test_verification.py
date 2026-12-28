import json
import unittest
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

from app import main

RealAsyncClient = httpx.AsyncClient


def completion(text):
    return httpx.Response(200, json={"choices": [{"message": {"content": text}}]})


def refuse(request):
    raise httpx.ConnectError("refused", request=request)


class VerificationTest(unittest.TestCase):
    def ask(self, llm, upstage=None, tier="local_7b"):
        """LLM과 Upstage 응답을 가짜로 바꾸고 /api/chat을 호출합니다. upstage가 없으면 키 없음 상태입니다."""
        self.upstage_requests = []

        def handler(request):
            if request.url.host == "api.upstage.ai":
                self.upstage_requests.append(request)
                return upstage(request)
            return llm(request)

        def fake_client(**kwargs):
            return RealAsyncClient(transport=httpx.MockTransport(handler), **kwargs)

        with patch.object(main.auditor.upstage, "api_key", "test-key" if upstage else ""), \
                patch("httpx.AsyncClient", fake_client), TestClient(main.app) as client:
            return client.post("/api/chat", json={"query": "시맨틱 청킹이 뭐야?", "tier_override": tier})

    def status(self, upstage=None):
        res = self.ask(lambda r: completion("답변"), upstage)
        self.assertEqual(res.status_code, 200)
        return res.json()["supervisor_audit"]["status"]

    def test_no_key_is_unverified(self):
        self.assertEqual(self.status(), "UNVERIFIED")
        self.assertEqual(self.upstage_requests, [])

    def test_verdicts(self):
        self.assertEqual(self.status(lambda r: completion("grounded")), "APPROVED")
        self.assertEqual(self.status(lambda r: completion("notGrounded")), "FLAGGED_WITH_WARNING")
        self.assertEqual(self.status(lambda r: completion("notSure")), "FLAGGED_WITH_WARNING")

    def test_upstage_failures_are_unverified(self):
        for failure in (
            refuse,
            lambda r: httpx.Response(404, text="404 page not found"),
            lambda r: httpx.Response(200, text="not json"),
            lambda r: httpx.Response(200, json={"choices": []}),
            lambda r: completion("something else"),
        ):
            self.assertEqual(self.status(failure), "UNVERIFIED")

    def test_upstage_request_format(self):
        self.status(lambda r: completion("grounded"))
        request = self.upstage_requests[0]
        body = json.loads(request.content)
        self.assertEqual(str(request.url), "https://api.upstage.ai/v1/chat/completions")
        self.assertEqual(body["model"], "groundedness-check")
        self.assertEqual([m["role"] for m in body["messages"]], ["user", "assistant"])
        self.assertIn("청킹", body["messages"][0]["content"])
        self.assertEqual(body["messages"][1]["content"], "답변")

    def test_llm_failures_return_503(self):
        failures = (
            refuse,
            lambda r: httpx.Response(500),
            lambda r: httpx.Response(200, text="not json"),
            lambda r: completion(""),
        )
        for tier in ("local_7b", "dgx_spark"):
            for failure in failures:
                res = self.ask(failure, lambda r: completion("grounded"), tier)
                self.assertEqual(res.status_code, 503)
                self.assertNotIn("answer", res.json())
                self.assertEqual(self.upstage_requests, [])


if __name__ == "__main__":
    unittest.main()
