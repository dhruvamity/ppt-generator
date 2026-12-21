"""Test formatter provider selection without contacting external services."""

import json
import os
import unittest
from unittest.mock import AsyncMock, patch

import httpx
from fastapi.testclient import TestClient
from google.genai import types
from google.genai.errors import ServerError

from backend.main import app, verify_token


GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
SOURCE = (
    "Questions 1–2: Use the data below.\n"
    "| A | B |\n| --- | --- |\n| 2 | 4 |\n"
    "Q.1: Which fraction equals one half?\n(A) $\\frac{1}{2}$\n(B) $\\frac{1}{3}$\n"
    "Answer: (A)\nSolution: One part out of two equal parts.\n"
    "Q.2: Find the trace of $\\begin{bmatrix}1&2\\cr 0&1\\end{bmatrix}$."
)
CONTEXT = "Use the data below.\n| A | B |\n| --- | --- |\n| 2 | 4 |"
QUESTIONS = [
    {
        "qText": "Which fraction equals one half?",
        "context": CONTEXT,
        "options": [
            {"label": "(A)", "text": r"$\frac{1}{2}$"},
            {"label": "(B)", "text": r"$\frac{1}{3}$"},
        ],
        "answer": "(A)",
        "solution": "One part out of two equal parts.",
        "tag": "MCQ",
        "topic": "Fractions",
    },
    {
        "qText": r"Find the trace of $\begin{bmatrix}1&2\cr 0&1\end{bmatrix}$.",
        "context": CONTEXT,
        "options": [],
        "answer": "",
        "solution": "",
        "tag": "",
        "topic": "Matrices",
    },
]


def groq_response(questions=QUESTIONS, *, content=None, finish_reason="stop"):
    if content is None:
        content = json.dumps({"questions": questions})
    return httpx.Response(
        200,
        json={"choices": [{"finish_reason": finish_reason, "message": {"content": content}}]},
        request=httpx.Request("POST", GROQ_URL),
    )


def gemini_response(*, finish_reason=types.FinishReason.STOP):
    return types.GenerateContentResponse(candidates=[
        types.Candidate(
            finish_reason=finish_reason,
            content=types.Content(role="model", parts=[types.Part(text=json.dumps(QUESTIONS))]),
        )
    ])


class FormatterProviderTests(unittest.TestCase):
    def setUp(self):
        self.enterContext(
            patch.dict(
                os.environ,
                {"GROQ_API_KEY": "test-groq-key", "GROQ_MODEL": "", "GEMINI_API_KEY": "test-gemini-key"},
            )
        )
        self.client = self.enterContext(TestClient(app))
        self.groq_post = self.enterContext(
            patch("backend.main.httpx.AsyncClient.post", new_callable=AsyncMock)
        )
        self.groq_post.return_value = groq_response()
        self.gemini_client = self.enterContext(patch("backend.main.genai.Client"))

        async_gemini = self.gemini_client.return_value.aio
        async_gemini.__aenter__.return_value = async_gemini
        self.gemini_generate = AsyncMock(return_value=gemini_response())
        async_gemini.models.generate_content = self.gemini_generate
        self.enterContext(patch.dict(app.dependency_overrides, {verify_token: lambda: {"sub": "test-user"}}))

    def generate(self, **kwargs):
        return self.client.post("/api/generate", json={"rawText": SOURCE, **kwargs})

    def assert_questions_preserved(self, response):
        self.assertEqual(response.status_code, 200, response.text)
        slides = response.json()["data"]
        self.assertEqual([slide["badge"] for slide in slides], ["Q.1", "Q.2"])
        self.assertEqual([slide["qText"] for slide in slides], [q["qText"] for q in QUESTIONS])
        self.assertEqual([slide["context"] for slide in slides], [CONTEXT, CONTEXT])
        self.assertEqual([option["label"] for option in slides[0]["options"]], ["A", "B"])
        self.assertEqual(slides[0]["options"][0]["text"], r"$\frac{1}{2}$")
        self.assertEqual(slides[0]["answer"], "A")
        self.assertEqual(slides[0]["solution"], QUESTIONS[0]["solution"])
        self.assertEqual(slides[1]["answer"], "")
        self.assertEqual(slides[1]["solution"], "")

    def assert_strict_objects(self, node):
        if isinstance(node, list):
            for entry in node:
                self.assert_strict_objects(entry)
        elif isinstance(node, dict):
            if node.get("type") == "object":
                self.assertIs(node["additionalProperties"], False)
                self.assertEqual(set(node["required"]), set(node["properties"]))
            for entry in node.values():
                self.assert_strict_objects(entry)

    def test_groq_is_first_and_uses_strict_json(self):
        self.assert_questions_preserved(self.generate(expectedQuestionCount=2))
        self.groq_post.assert_awaited_once()
        self.gemini_client.assert_not_called()

        request = self.groq_post.await_args
        self.assertEqual(request.args[0], GROQ_URL)
        self.assertEqual(request.kwargs["headers"]["Authorization"], "Bearer test-groq-key")
        payload = request.kwargs["json"]
        self.assertEqual(payload["model"], "openai/gpt-oss-120b")
        self.assertTrue(any(SOURCE in message["content"] for message in payload["messages"]))
        response_format = payload["response_format"]
        self.assertEqual(response_format["type"], "json_schema")
        schema_config = response_format["json_schema"]
        self.assertIs(schema_config["strict"], True)
        self.assertEqual(schema_config["schema"]["properties"]["questions"]["type"], "array")
        self.assert_strict_objects(schema_config["schema"])

    def test_qwen_can_be_selected_and_groq_works_without_gemini(self):
        with patch.dict(os.environ, {"GROQ_MODEL": "qwen/qwen3.8-27b", "GEMINI_API_KEY": ""}):
            self.assert_questions_preserved(self.generate())
        self.assertEqual(self.groq_post.await_args.kwargs["json"]["model"], "qwen/qwen3.8-27b")
        self.gemini_client.assert_not_called()

    def test_gemini_is_used_directly_without_groq_key(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": ""}):
            self.assert_questions_preserved(self.generate())
        self.groq_post.assert_not_awaited()
        self.gemini_generate.assert_awaited_once()
        self.assertEqual(self.gemini_client.call_args.kwargs["http_options"].api_version, "v1beta")
        self.assertEqual(self.gemini_client.call_args.kwargs["api_key"], "test-gemini-key")
        self.assertEqual(self.gemini_generate.await_args.kwargs["model"], "gemini-3.5-flash-lite")
        self.assertIn(SOURCE, self.gemini_generate.await_args.kwargs["contents"])

    def test_groq_failures_fall_back_to_gemini(self):
        errors = {
            "rate limit": httpx.Response(429, request=httpx.Request("POST", GROQ_URL)),
            "timeout": httpx.ReadTimeout("Groq timeout"),
            "malformed response": groq_response(content="{broken json"),
            "invalid question shape": groq_response([QUESTIONS[0], {**QUESTIONS[1], "options": "A, B"}]),
            "truncated response": groq_response(finish_reason="length"),
            "empty response": groq_response([]),
            "missing question": groq_response(QUESTIONS[:1]),
        }
        for reason, result in errors.items():
            with self.subTest(reason=reason):
                self.groq_post.reset_mock(side_effect=True)
                self.gemini_generate.reset_mock()
                if isinstance(result, Exception):
                    self.groq_post.side_effect = result
                else:
                    self.groq_post.return_value = result
                self.assert_questions_preserved(self.generate(expectedQuestionCount=2))
                self.groq_post.assert_awaited_once()
                self.gemini_generate.assert_awaited_once()

    def test_missing_keys_return_a_configuration_error_without_calling_providers(self):
        with patch.dict(os.environ, {"GROQ_API_KEY": "", "GEMINI_API_KEY": ""}):
            response = self.generate()
        self.assertEqual(response.status_code, 503)
        self.groq_post.assert_not_awaited()
        self.gemini_client.assert_not_called()

    def test_provider_errors_hide_provider_response_details(self):
        self.groq_post.return_value = httpx.Response(
            403, text="private groq provider detail", request=httpx.Request("POST", GROQ_URL)
        )
        self.gemini_generate.side_effect = ServerError(
            503, {"error": {"message": "private gemini provider detail"}}
        )
        response = self.generate()
        self.assertEqual(response.status_code, 502)
        self.assertNotIn("private groq provider detail", response.text)
        self.assertNotIn("private gemini provider detail", response.text)

    def test_rate_limit_status_survives_when_there_is_no_fallback_key(self):
        self.groq_post.return_value = httpx.Response(429, request=httpx.Request("POST", GROQ_URL))
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            response = self.generate()
        self.assertEqual(response.status_code, 429)
        self.groq_post.assert_awaited_once()
        self.gemini_client.assert_not_called()

    def test_gemini_truncation_is_rejected_even_if_the_json_is_valid(self):
        self.gemini_generate.return_value = gemini_response(finish_reason=types.FinishReason.MAX_TOKENS)
        with patch.dict(os.environ, {"GROQ_API_KEY": ""}):
            self.assertEqual(self.generate().status_code, 502)

    def test_unsigned_requests_never_reach_the_providers(self):
        with patch.dict(app.dependency_overrides, clear=True):
            response = self.generate()
        self.assertIn(response.status_code, (401, 403))
        self.groq_post.assert_not_awaited()
        self.gemini_client.assert_not_called()

    def test_nonpositive_expected_count_is_rejected_before_calling_providers(self):
        self.assertEqual(self.generate(expectedQuestionCount=0).status_code, 422)
        self.groq_post.assert_not_awaited()
        self.gemini_client.assert_not_called()
