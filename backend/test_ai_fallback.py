import unittest
from unittest.mock import patch

from app.services.ai_service import (
    generate_ai_content,
    AIServiceError,
    ProviderUnavailableError,
)


class TestAIFallback(unittest.TestCase):

    @patch("app.services.ai_service.generate_with_groq")
    @patch("app.services.ai_service.generate_with_gemini")
    def test_primary_success(self, gemini, groq):

        gemini.return_value = {
            "content": "Python lesson",
            "provider": "gemini",
            "model": "test-model",
        }

        result = generate_ai_content("Explain Python")

        self.assertEqual(result["provider"], "gemini")
        self.assertFalse(result["fallback_used"])

        groq.assert_not_called()

    @patch("app.services.ai_service.generate_with_groq")
    @patch("app.services.ai_service.generate_with_gemini")
    def test_automatic_fallback(self, gemini, groq):

        gemini.side_effect = TimeoutError()

        groq.return_value = {
            "content": "Python lesson from Groq",
            "provider": "groq",
            "model": "test-model",
        }

        result = generate_ai_content("Explain Python")

        self.assertEqual(result["provider"], "groq")
        self.assertTrue(result["fallback_used"])

        groq.assert_called_once()

    @patch("app.services.ai_service.generate_with_groq")
    @patch("app.services.ai_service.generate_with_gemini")
    def test_both_providers_fail(self, gemini, groq):

        gemini.side_effect = TimeoutError()
        groq.side_effect = ProviderUnavailableError()

        with self.assertRaises(AIServiceError):
            generate_ai_content("Explain Python")

    @patch("app.services.ai_service.generate_with_groq")
    @patch("app.services.ai_service.generate_with_gemini")
    def test_non_eligible_failure(self, gemini, groq):

        gemini.side_effect = ValueError("Invalid request")

        with self.assertRaises(AIServiceError):
            generate_ai_content("Explain Python")

        groq.assert_not_called()


if __name__ == "__main__":
    unittest.main()