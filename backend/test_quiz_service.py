import json
import unittest

from unittest.mock import patch

from app.schemas.quiz import QuizRequest

from app.services.ai_service import AIServiceError

from app.services.quiz_service import (
    resolve_quiz_difficulty,
    parse_quiz_content,
    generate_quiz_content,
)


class TestQuizService(unittest.TestCase):

    def setUp(self):

        self.request = QuizRequest(
            subject="Python",
            topic="Lists",
        )

        self.profile = {
            "skill_level": "intermediate",
            "learning_goal": "interview_preparation",
            "teaching_preferences": ["code_first"],
            "content_depth": "balanced",
        }

        self.quiz_data = {
            "title": "Python Lists Quiz",
            "questions": [
                {
                    "question": (
                        f"Sample question number {i}?"
                    ),
                    "options": [
                        "Option A",
                        "Option B",
                        "Option C",
                        "Option D",
                    ],
                    "correct_option_index": i % 4,
                    "explanation": (
                        "Sample educational explanation."
                    ),
                    "concept": "Python lists",
                    "question_type": "conceptual",
                }
                for i in range(1, 6)
            ],
        }

    # Difficulty resolution tests

    def test_automatic_difficulty(self):

        result = resolve_quiz_difficulty(
            self.request,
            self.profile,
        )

        self.assertEqual(result, "intermediate")

    def test_explicit_difficulty(self):

        request = QuizRequest(
            subject="Python",
            topic="Lists",
            difficulty="advanced",
        )

        result = resolve_quiz_difficulty(
            request,
            self.profile,
        )

        self.assertEqual(result, "advanced")

    def test_default_difficulty(self):

        result = resolve_quiz_difficulty(
            self.request
        )

        self.assertEqual(result, "beginner")

    def test_personalization_disabled(self):

        request = QuizRequest(
            subject="Python",
            topic="Lists",
            personalize=False,
        )

        result = resolve_quiz_difficulty(
            request,
            self.profile,
        )

        self.assertEqual(result, "beginner")

    # AI response validation tests

    def test_valid_quiz_json(self):

        result = parse_quiz_content(
            json.dumps(self.quiz_data),
            self.request,
        )

        self.assertEqual(len(result.questions), 5)

    def test_markdown_wrapped_json(self):

        raw_content = (
            "```json\n"
            + json.dumps(self.quiz_data)
            + "\n```"
        )

        result = parse_quiz_content(
            raw_content,
            self.request,
        )

        self.assertEqual(len(result.questions), 5)

    def test_invalid_json(self):

        with self.assertRaises(AIServiceError):

            parse_quiz_content(
                "This is not valid JSON",
                self.request,
            )

    def test_wrong_question_count(self):

        request = QuizRequest(
            subject="Python",
            topic="Lists",
            question_count=10,
        )

        with self.assertRaises(AIServiceError):

            parse_quiz_content(
                json.dumps(self.quiz_data),
                request,
            )

    def test_wrong_question_style(self):

        request = QuizRequest(
            subject="Python",
            topic="Lists",
            question_style="output_prediction",
        )

        with self.assertRaises(AIServiceError):

            parse_quiz_content(
                json.dumps(self.quiz_data),
                request,
            )

    # Mocked AI generation tests

    @patch(
        "app.services.quiz_service.generate_ai_content"
    )
    def test_generate_quiz(self, mock_generate):

        mock_generate.return_value = {
            "content": json.dumps(self.quiz_data),
            "provider": "gemini",
            "model": "test-gemini-model",
            "fallback_used": False,
        }

        result = generate_quiz_content(
            request=self.request,
            subject="Python",
            topic="Lists",
            profile=self.profile,
        )

        self.assertEqual(
            result["difficulty"],
            "intermediate",
        )

        self.assertEqual(
            result["question_count"],
            5,
        )

        self.assertTrue(result["personalized"])

        self.assertEqual(
            result["provider"],
            "gemini",
        )

        self.assertEqual(
            [
                question["id"]
                for question in result["questions"]
            ],
            [1, 2, 3, 4, 5],
        )

        self.assertIn(
            "correct_option_index",
            result["questions"][0],
        )

        mock_generate.assert_called_once()

    @patch(
        "app.services.quiz_service.generate_ai_content"
    )
    def test_fallback_metadata(self, mock_generate):

        mock_generate.return_value = {
            "content": json.dumps(self.quiz_data),
            "provider": "groq",
            "model": "test-groq-model",
            "fallback_used": True,
        }

        result = generate_quiz_content(
            request=self.request,
            subject="Python",
            topic="Lists",
        )

        self.assertEqual(
            result["provider"],
            "groq",
        )

        self.assertTrue(
            result["fallback_used"]
        )

    @patch(
        "app.services.quiz_service.generate_ai_content"
    )
    def test_ai_service_failure(self, mock_generate):

        mock_generate.side_effect = AIServiceError(
            "AI services unavailable"
        )

        with self.assertRaises(AIServiceError):

            generate_quiz_content(
                request=self.request,
                subject="Python",
                topic="Lists",
            )


if __name__ == "__main__":
    unittest.main()