import unittest

from pydantic import ValidationError

from app.schemas.quiz import (
    QuizRequest,
    GeneratedQuestion,
    GeneratedQuiz,
    PublicQuizQuestion,
)


class TestQuizSchemas(unittest.TestCase):

    def setUp(self):

        self.question = {
            "question": "What is the output of len([1, 2, 3])?",
            "options": ["1", "2", "3", "Error"],
            "correct_option_index": 2,
            "explanation": "The list contains three elements.",
            "concept": "Python lists",
            "question_type": "output_prediction",
        }

    def test_independent_quiz(self):

        request = QuizRequest(
            subject="Python",
            topic="Lists",
        )

        self.assertEqual(request.question_count, 5)
        self.assertEqual(request.difficulty, "automatic")
        self.assertEqual(request.question_style, "smart_mix")

    def test_lesson_based_quiz(self):

        request = QuizRequest(lesson_id=5)

        self.assertEqual(request.lesson_id, 5)

    def test_missing_topic(self):

        with self.assertRaises(ValidationError):
            QuizRequest(subject="Python")

    def test_invalid_question_count(self):

        with self.assertRaises(ValidationError):
            QuizRequest(
                subject="Python",
                topic="Lists",
                question_count=7,
            )

    def test_valid_generated_question(self):

        question = GeneratedQuestion(**self.question)

        self.assertEqual(
            question.correct_option_index,
            2,
        )

    def test_invalid_answer_index(self):

        data = {
            **self.question,
            "correct_option_index": 4,
        }

        with self.assertRaises(ValidationError):
            GeneratedQuestion(**data)

    def test_duplicate_options(self):

        data = {
            **self.question,
            "options": ["1", "2", "2", "Error"],
        }

        with self.assertRaises(ValidationError):
            GeneratedQuestion(**data)

    def test_empty_option(self):

        data = {
            **self.question,
            "options": ["1", "2", " ", "Error"],
        }

        with self.assertRaises(ValidationError):
            GeneratedQuestion(**data)

    def test_insufficient_options(self):

        data = {
            **self.question,
            "options": ["1", "2", "3"],
        }

        with self.assertRaises(ValidationError):
            GeneratedQuestion(**data)

    def test_duplicate_questions(self):

        with self.assertRaises(ValidationError):
            GeneratedQuiz(
                title="Python Quiz",
                questions=[self.question] * 5,
            )

    def test_valid_generated_quiz(self):

        questions = [
            {
                **self.question,
                "question": f"Sample question number {i}?",
            }
            for i in range(1, 6)
        ]

        quiz = GeneratedQuiz(
            title="Python Quiz",
            questions=questions,
        )

        self.assertEqual(len(quiz.questions), 5)

    def test_public_question_hides_answers(self):

        question = PublicQuizQuestion(
            id=1,
            **self.question,
        )

        result = question.model_dump()

        self.assertNotIn(
            "correct_option_index",
            result,
        )

        self.assertNotIn("explanation", result)
        self.assertNotIn("concept", result)


if __name__ == "__main__":
    unittest.main()