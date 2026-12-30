import unittest

from unittest.mock import Mock

from app.schemas.quiz import QuizRequest

from app.services.quiz_service import (
    resolve_quiz_difficulty,
)

from app.services.quiz_prompt_service import (
    build_quiz_prompt,
)

from app.routers.quizzes import (
    get_existing_concepts,
)


class TestAdaptiveQuiz(unittest.TestCase):

    def setUp(self):

        self.request = QuizRequest(
            subject="Python",
            topic="Lists",
            difficulty="automatic",
            personalize=True,
        )

        self.profile = {
            "skill_level": "intermediate",
            "personalization_enabled": True,
        }


    def test_adaptive_difficulty_used(self):

        result = resolve_quiz_difficulty(
            request=self.request,
            profile=self.profile,
            adaptive_difficulty="advanced",
        )

        self.assertEqual(result, "advanced")


    def test_manual_difficulty_priority(self):

        request = self.request.model_copy(
            update={"difficulty": "beginner"}
        )

        result = resolve_quiz_difficulty(
            request=request,
            profile=self.profile,
            adaptive_difficulty="advanced",
        )

        self.assertEqual(result, "beginner")


    def test_profile_difficulty_fallback(self):

        result = resolve_quiz_difficulty(
            request=self.request,
            profile=self.profile,
        )

        self.assertEqual(result, "intermediate")


    def test_quiz_personalization_disabled(self):

        request = self.request.model_copy(
            update={"personalize": False}
        )

        result = resolve_quiz_difficulty(
            request=request,
            profile=self.profile,
            adaptive_difficulty="advanced",
        )

        self.assertEqual(result, "beginner")


    def test_global_personalization_disabled(self):

        profile = {
            **self.profile,
            "personalization_enabled": False,
        }

        result = resolve_quiz_difficulty(
            request=self.request,
            profile=profile,
            adaptive_difficulty="advanced",
        )

        self.assertEqual(result, "beginner")


    def test_manual_selection_without_personalization(self):

        request = self.request.model_copy(
            update={
                "difficulty": "advanced",
                "personalize": False,
            }
        )

        result = resolve_quiz_difficulty(
            request=request,
            profile=self.profile,
            adaptive_difficulty="beginner",
        )

        self.assertEqual(result, "advanced")


    def test_existing_concepts_in_prompt(self):

        result = build_quiz_prompt(
            request=self.request,
            subject="Python",
            topic="Lists",
            difficulty="intermediate",
            profile=self.profile,
            existing_concepts=[
                "python list indexing"
            ],
        )

        self.assertIn(
            '["python list indexing"]',
            result["prompt"],
        )


    def test_concepts_excluded_without_personalization(self):

        request = self.request.model_copy(
            update={"personalize": False}
        )

        result = build_quiz_prompt(
            request=request,
            subject="Python",
            topic="Lists",
            difficulty="beginner",
            profile=self.profile,
            existing_concepts=[
                "python list indexing"
            ],
        )

        self.assertNotIn(
            '["python list indexing"]',
            result["prompt"],
        )

        self.assertFalse(result["personalized"])


    def test_concepts_excluded_when_globally_disabled(self):

        profile = {
            **self.profile,
            "personalization_enabled": False,
        }

        result = build_quiz_prompt(
            request=self.request,
            subject="Python",
            topic="Lists",
            difficulty="beginner",
            profile=profile,
            existing_concepts=[
                "python list indexing"
            ],
        )

        self.assertNotIn(
            '["python list indexing"]',
            result["prompt"],
        )

        self.assertFalse(result["personalized"])


    def test_concept_quality_instructions(self):

        result = build_quiz_prompt(
            request=self.request,
            subject="Python",
            topic="Lists",
            difficulty="intermediate",
            profile=self.profile,
        )

        self.assertIn(
            "CONCEPT LABEL QUALITY REQUIREMENTS",
            result["prompt"],
        )


    def test_generic_concepts_filtered(self):

        db = Mock()

        db.scalars.return_value.all.return_value = [
            "error",
            "output",
            "head",
            "html image elements",
            "html tag syntax",
        ]

        result = get_existing_concepts(
            db=db,
            user_id=1,
            subject="HTML",
        )

        self.assertEqual(
            result,
            [
                "html image elements",
                "html tag syntax",
            ],
        )


    def test_existing_concepts_limit(self):

        db = Mock()

        db.scalars.return_value.all.return_value = [
            f"technical concept {index}"
            for index in range(30)
        ]

        result = get_existing_concepts(
            db=db,
            user_id=1,
            subject="Python",
        )

        self.assertEqual(len(result), 20)


    def test_no_existing_concepts(self):

        db = Mock()

        db.scalars.return_value.all.return_value = []

        result = get_existing_concepts(
            db=db,
            user_id=1,
            subject="Python",
        )

        self.assertEqual(result, [])


if __name__ == "__main__":

    unittest.main()