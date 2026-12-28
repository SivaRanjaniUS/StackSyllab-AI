import json
import unittest

from unittest.mock import patch
from pydantic import ValidationError

from app.schemas.learning import LearningRequest
from app.schemas.profile import ProfileRequest

from app.services.prompt_service import (
    build_learning_prompt,
)

from app.services.learning_service import (
    parse_lesson_content,
    generate_learning_content,
)

from app.services.ai_service import AIServiceError


SAMPLE_LESSON = {
    "title": "Python Lists",
    "introduction": "Learn how Python lists work.",
    "learning_objectives": [
        "Understand Python lists"
    ],
    "sections": [
        {
            "heading": "Introduction to Lists",
            "content": "Lists are ordered collections.",
            "code_examples": []
        }
    ],
    "key_takeaways": [
        "Lists are mutable."
    ]
}


class TestLearningService(unittest.TestCase):

    def setUp(self):

        self.profile = ProfileRequest(
            skill_level="intermediate",
            teaching_preferences=["storytelling"],
            personalization_enabled=True,
        )

        self.request = LearningRequest(
            subject="Python",
            topic="Lists",
        )

    def test_profile_personalization(self):

        result = build_learning_prompt(
            self.request,
            self.profile,
        )

        self.assertEqual(
            result["skill_level"],
            "intermediate"
        )

        self.assertTrue(result["personalized"])

        self.assertIn(
            "Use relatable stories",
            result["prompt"]
        )

    def test_skill_level_override(self):

        self.request.skill_level = "advanced"

        result = build_learning_prompt(
            self.request,
            self.profile,
        )

        self.assertEqual(
            result["skill_level"],
            "advanced"
        )

    def test_request_personalization_disabled(self):

        self.request.personalize = False

        result = build_learning_prompt(
            self.request,
            self.profile,
        )

        self.assertFalse(result["personalized"])

        self.assertEqual(
            result["skill_level"],
            "beginner"
        )

        self.assertNotIn(
            "Use relatable stories",
            result["prompt"]
        )

    def test_global_personalization_disabled(self):

        self.profile.personalization_enabled = False

        result = build_learning_prompt(
            self.request,
            self.profile,
        )

        self.assertFalse(result["personalized"])

    def test_valid_json(self):

        lesson = parse_lesson_content(
            json.dumps(SAMPLE_LESSON)
        )

        self.assertEqual(
            lesson.title,
            "Python Lists"
        )

    def test_markdown_wrapped_json(self):

        raw_content = (
            "```json\n"
            + json.dumps(SAMPLE_LESSON)
            + "\n```"
        )

        lesson = parse_lesson_content(raw_content)

        self.assertEqual(
            lesson.title,
            "Python Lists"
        )

    def test_invalid_json(self):

        with self.assertRaises(AIServiceError):

            parse_lesson_content(
                "This is not JSON"
            )

    def test_missing_required_fields(self):

        with self.assertRaises(AIServiceError):

            parse_lesson_content(
                '{"title": "Incomplete lesson"}'
            )

    def test_unsupported_subject(self):

        with self.assertRaises(ValidationError):

            LearningRequest(
                subject="Cooking",
                topic="Making pasta",
            )

    def test_unsupported_content_type(self):

        with self.assertRaises(ValidationError):

            LearningRequest(
                subject="Python",
                topic="Lists",
                content_type="invalid_type",
            )

    @patch(
        "app.services.learning_service.generate_ai_content"
    )
    def test_complete_generation(self, mock_ai):

        mock_ai.return_value = {
            "content": json.dumps(SAMPLE_LESSON),
            "provider": "gemini",
            "model": "test-model",
            "fallback_used": False,
        }

        result = generate_learning_content(
            self.request,
            self.profile,
        )

        self.assertEqual(
            result.lesson.title,
            "Python Lists"
        )

        self.assertEqual(
            result.skill_level,
            "intermediate"
        )

        self.assertTrue(result.personalized)

        mock_ai.assert_called_once()


if __name__ == "__main__":
    unittest.main()