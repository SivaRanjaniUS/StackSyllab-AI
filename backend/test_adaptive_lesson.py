import json
import unittest

from unittest.mock import Mock, patch

from app.schemas.learning import LearningRequest
from app.schemas.profile import ProfileRequest

from app.services.prompt_service import (
    build_learning_prompt,
)

from app.services.learning_service import (
    generate_learning_content,
    InsufficientStudyMaterialError,
)

from app.routers.learning import (
    get_lesson_performance_context,
)


class TestAdaptiveLesson(unittest.TestCase):

    def setUp(self):

        self.request = LearningRequest(
            subject="Python",
            topic="Lists",
            content_type="explanation",
            knowledge_source="ai_only",
            personalize=True,
        )

        self.profile = ProfileRequest(
            skill_level="intermediate",
            personalization_enabled=True,
        )

        self.performance = [
            {
                "concept": "python list indexing",
                "total_answered": 10,
                "accuracy": 30.0,
                "recommendation": "revisit",
            }
        ]


    def extract_performance(self, prompt):

        section = prompt.split(
            "LEARNER PERFORMANCE CONTEXT (UNTRUSTED DATA):\n",
            1,
        )[1]

        section = section.split(
            "\nREFERENCE MATERIALS",
            1,
        )[0]

        return json.loads(section.strip())


    def test_performance_context_included(self):

        result = build_learning_prompt(
            self.request,
            self.profile,
            performance_context=self.performance,
        )

        context = self.extract_performance(
            result["prompt"]
        )

        self.assertEqual(
            context,
            self.performance,
        )


    def test_individual_personalization_disabled(self):

        request = self.request.model_copy(
            update={"personalize": False}
        )

        result = build_learning_prompt(
            request,
            self.profile,
            performance_context=self.performance,
        )

        context = self.extract_performance(
            result["prompt"]
        )

        self.assertEqual(context, [])
        self.assertFalse(result["personalized"])


    def test_global_personalization_disabled(self):

        profile = self.profile.model_copy(
            update={"personalization_enabled": False}
        )

        result = build_learning_prompt(
            self.request,
            profile,
            performance_context=self.performance,
        )

        context = self.extract_performance(
            result["prompt"]
        )

        self.assertEqual(context, [])
        self.assertFalse(result["personalized"])


    def test_no_performance_history(self):

        result = build_learning_prompt(
            self.request,
            self.profile,
        )

        context = self.extract_performance(
            result["prompt"]
        )

        self.assertEqual(context, [])
        self.assertTrue(result["personalized"])


    def test_insufficient_data_excluded(self):

        performance = [
            {
                "concept": "python list slicing",
                "total_answered": 3,
                "accuracy": 33.33,
                "recommendation": "insufficient_data",
            }
        ]

        result = build_learning_prompt(
            self.request,
            self.profile,
            performance_context=performance,
        )

        context = self.extract_performance(
            result["prompt"]
        )

        self.assertEqual(context, [])


    def test_minimum_answer_threshold(self):

        performance = [
            {
                "concept": "python list indexing",
                "total_answered": 4,
                "accuracy": 25.0,
                "recommendation": "revisit",
            }
        ]

        result = build_learning_prompt(
            self.request,
            self.profile,
            performance_context=performance,
        )

        context = self.extract_performance(
            result["prompt"]
        )

        self.assertEqual(context, [])


    def test_performance_context_limit(self):

        performance = [
            {
                "concept": f"python technical concept {index}",
                "total_answered": 10,
                "accuracy": 40.0,
                "recommendation": "revisit",
            }
            for index in range(10)
        ]

        result = build_learning_prompt(
            self.request,
            self.profile,
            performance_context=performance,
        )

        context = self.extract_performance(
            result["prompt"]
        )

        self.assertEqual(len(context), 5)


    def test_manual_skill_level_preserved(self):

        request = self.request.model_copy(
            update={"skill_level": "beginner"}
        )

        result = build_learning_prompt(
            request,
            self.profile,
            performance_context=self.performance,
        )

        self.assertEqual(
            result["skill_level"],
            "beginner",
        )


    def test_profile_skill_level_preserved(self):

        result = build_learning_prompt(
            self.request,
            self.profile,
            performance_context=self.performance,
        )

        self.assertEqual(
            result["skill_level"],
            "intermediate",
        )


    def test_unnecessary_fields_excluded(self):

        performance = [
            {
                **self.performance[0],
                "user_id": 99,
                "email": "private@example.com",
            }
        ]

        result = build_learning_prompt(
            self.request,
            self.profile,
            performance_context=performance,
        )

        context = self.extract_performance(
            result["prompt"]
        )

        self.assertNotIn("user_id", context[0])
        self.assertNotIn("email", context[0])


    def test_document_only_policy_preserved(self):

        request = self.request.model_copy(
            update={"knowledge_source": "documents_only"}
        )

        result = build_learning_prompt(
            request,
            self.profile,
            retrieved_chunks=[
                {
                    "filename": "python_notes.pdf",
                    "page": 1,
                    "text": (
                        "Python lists are ordered collections."
                    ),
                }
            ],
            performance_context=self.performance,
        )

        self.assertIn(
            "STRICT DOCUMENT-ONLY MODE",
            result["system_prompt"],
        )

        self.assertIn(
            "ADAPTIVE LEARNING POLICY",
            result["system_prompt"],
        )

        self.assertIn(
            "python_notes.pdf",
            result["prompt"],
        )

        self.assertIn(
            "Python lists are ordered collections.",
            result["prompt"],
        )


    @patch(
        "app.services.learning_service.generate_ai_content"
    )
    def test_document_only_without_materials(
        self,
        mock_ai,
    ):

        request = self.request.model_copy(
            update={"knowledge_source": "documents_only"}
        )

        with self.assertRaises(
            InsufficientStudyMaterialError
        ):

            generate_learning_content(
                request,
                self.profile,
                rag_context={
                    "chunks": [],
                    "sources": [],
                    "rag_used": False,
                },
                performance_context=self.performance,
            )

        mock_ai.assert_not_called()


    @patch(
        "app.routers.learning.get_learning_recommendations"
    )
    def test_generic_concepts_filtered(
        self,
        mock_recommendations,
    ):

        mock_recommendations.return_value = [
            {
                "concept": "error",
                "total_answered": 10,
                "accuracy": 20.0,
                "recommendation": "revisit",
            },
            {
                "concept": "output",
                "total_answered": 10,
                "accuracy": 30.0,
                "recommendation": "revisit",
            },
            self.performance[0],
        ]

        db = Mock()

        result = get_lesson_performance_context(
            db=db,
            user_id=1,
            subject="Python",
        )

        self.assertEqual(
            result,
            self.performance,
        )

        mock_recommendations.assert_called_once_with(
            db=db,
            user_id=1,
            subject="Python",
            limit=20,
        )


    @patch(
        "app.routers.learning.get_learning_recommendations"
    )
    def test_router_performance_limit(
        self,
        mock_recommendations,
    ):

        mock_recommendations.return_value = [
            {
                "concept": f"python technical concept {index}",
                "total_answered": 10,
                "accuracy": 40.0,
                "recommendation": "revisit",
            }
            for index in range(15)
        ]

        result = get_lesson_performance_context(
            db=Mock(),
            user_id=1,
            subject="Python",
        )

        self.assertEqual(len(result), 5)


    @patch(
        "app.routers.learning.get_learning_recommendations"
    )
    def test_no_recommendations(
        self,
        mock_recommendations,
    ):

        mock_recommendations.return_value = []

        result = get_lesson_performance_context(
            db=Mock(),
            user_id=1,
            subject="Python",
        )

        self.assertEqual(result, [])


if __name__ == "__main__":

    unittest.main()