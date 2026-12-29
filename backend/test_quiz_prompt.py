import unittest

from app.schemas.quiz import QuizRequest
from app.services.quiz_prompt_service import (
    build_quiz_prompt,
)


class TestQuizPrompt(unittest.TestCase):

    def setUp(self):

        self.request = QuizRequest(
            subject="Python",
            topic="Lists",
        )

        self.profile = {
            "learning_goal": "interview_preparation",
            "teaching_preferences": [
                "code_first",
                "real_world_examples",
            ],
            "content_depth": "balanced",
        }

    def test_independent_quiz_prompt(self):

        result = build_quiz_prompt(
            request=self.request,
            subject="Python",
            topic="Lists",
            difficulty="beginner",
        )

        self.assertIn(
            "accurate general",
            result["prompt"],
        )

        self.assertFalse(result["personalized"])

    def test_personalized_prompt(self):

        result = build_quiz_prompt(
            request=self.request,
            subject="Python",
            topic="Lists",
            difficulty="intermediate",
            profile=self.profile,
        )

        self.assertTrue(result["personalized"])

        self.assertIn(
            "interview_preparation",
            result["prompt"],
        )

        self.assertIn(
            "code_first",
            result["prompt"],
        )

    def test_personalization_disabled(self):

        request = QuizRequest(
            subject="Python",
            topic="Lists",
            personalize=False,
        )

        result = build_quiz_prompt(
            request=request,
            subject="Python",
            topic="Lists",
            difficulty="beginner",
            profile=self.profile,
        )

        self.assertFalse(result["personalized"])

        self.assertNotIn(
            "interview_preparation",
            result["prompt"],
        )

    def test_lesson_based_prompt(self):

        request = QuizRequest(lesson_id=5)

        result = build_quiz_prompt(
            request=request,
            subject="Python",
            topic="Lists",
            difficulty="beginner",
            lesson_content={
                "title": "Understanding Python Lists",
                "introduction": "Python lists are mutable.",
            },
        )

        self.assertIn(
            "Python lists are mutable.",
            result["prompt"],
        )

        self.assertIn(
            "Base the quiz primarily",
            result["prompt"],
        )

    def test_custom_question_count(self):

        request = QuizRequest(
            subject="Python",
            topic="Lists",
            question_count=10,
        )

        result = build_quiz_prompt(
            request=request,
            subject="Python",
            topic="Lists",
            difficulty="intermediate",
        )

        self.assertIn(
            "Generate exactly 10 questions.",
            result["prompt"],
        )

    def test_custom_question_style(self):

        request = QuizRequest(
            subject="Python",
            topic="Lists",
            question_style="output_prediction",
        )

        result = build_quiz_prompt(
            request=request,
            subject="Python",
            topic="Lists",
            difficulty="advanced",
        )

        self.assertIn(
            "predict their output",
            result["prompt"],
        )

        self.assertEqual(
            result["difficulty"],
            "advanced",
        )

    def test_prompt_injection_protection(self):

        result = build_quiz_prompt(
            request=self.request,
            subject="Python",
            topic="Lists",
            difficulty="beginner",
        )

        self.assertIn(
            "untrusted reference data",
            result["system_prompt"],
        )

    def test_json_schema_included(self):

        result = build_quiz_prompt(
            request=self.request,
            subject="Python",
            topic="Lists",
            difficulty="beginner",
        )

        self.assertIn(
            "REQUIRED JSON SCHEMA",
            result["prompt"],
        )

        self.assertIn(
            "correct_option_index",
            result["prompt"],
        )


if __name__ == "__main__":
    unittest.main()