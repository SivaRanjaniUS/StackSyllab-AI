import unittest

from datetime import datetime, timezone
from types import SimpleNamespace

from app.schemas.quiz_attempt import SubmittedAnswer

from app.services.quiz_attempt_service import (
    evaluate_quiz,
    build_attempt_response,
    QuizEvaluationError,
)


class QuizAttemptServiceTests(unittest.TestCase):

    def make_questions(self, count=5):

        return [
            {
                "id": index,
                "question": f"Sample question {index}",
                "options": [
                    "Option A",
                    "Option B",
                    "Option C",
                    "Option D",
                ],
                "correct_option_index": index % 4,
                "explanation": f"Explanation {index}",
                "concept": "Python functions",
                "question_type": "conceptual",
            }
            for index in range(1, count + 1)
        ]


    def make_answers(self, count=5):

        return [
            SubmittedAnswer(
                question_id=index,
                selected_option_index=index % 4,
            )
            for index in range(1, count + 1)
        ]


    def test_all_correct(self):

        result = evaluate_quiz(
            self.make_questions(),
            self.make_answers(),
        )

        self.assertEqual(result["correct_count"], 5)
        self.assertEqual(result["incorrect_count"], 0)
        self.assertEqual(result["score_percentage"], 100)


    def test_all_incorrect(self):

        answers = [
            SubmittedAnswer(
                question_id=index,
                selected_option_index=(index + 1) % 4,
            )
            for index in range(1, 6)
        ]

        result = evaluate_quiz(
            self.make_questions(),
            answers,
        )

        self.assertEqual(result["correct_count"], 0)
        self.assertEqual(result["incorrect_count"], 5)
        self.assertEqual(result["score_percentage"], 0)


    def test_partial_score(self):

        answers = self.make_answers()

        answers[0] = SubmittedAnswer(
            question_id=1,
            selected_option_index=0,
        )

        result = evaluate_quiz(
            self.make_questions(),
            answers,
        )

        self.assertEqual(result["correct_count"], 4)
        self.assertEqual(result["incorrect_count"], 1)
        self.assertEqual(result["score_percentage"], 80)


    def test_score_rounding(self):

        answers = self.make_answers(15)

        answers[0] = SubmittedAnswer(
            question_id=1,
            selected_option_index=0,
        )

        result = evaluate_quiz(
            self.make_questions(15),
            answers,
        )

        self.assertEqual(
            result["score_percentage"],
            93.33,
        )


    def test_missing_answer(self):

        answers = self.make_answers()[:-1]

        with self.assertRaises(QuizEvaluationError):

            evaluate_quiz(
                self.make_questions(),
                answers,
            )


    def test_unknown_question_id(self):

        answers = self.make_answers()

        answers[0] = SubmittedAnswer(
            question_id=999,
            selected_option_index=0,
        )

        with self.assertRaises(QuizEvaluationError):

            evaluate_quiz(
                self.make_questions(),
                answers,
            )


    def test_duplicate_question_id(self):

        answers = self.make_answers()

        answers.append(answers[0])

        with self.assertRaises(QuizEvaluationError):

            evaluate_quiz(
                self.make_questions(),
                answers,
            )


    def test_extra_answer(self):

        answers = self.make_answers()

        answers.append(
            SubmittedAnswer(
                question_id=6,
                selected_option_index=0,
            )
        )

        with self.assertRaises(QuizEvaluationError):

            evaluate_quiz(
                self.make_questions(),
                answers,
            )


    def test_empty_quiz(self):

        with self.assertRaises(QuizEvaluationError):

            evaluate_quiz([], [])


    def test_unordered_answers(self):

        answers = list(
            reversed(self.make_answers())
        )

        result = evaluate_quiz(
            self.make_questions(),
            answers,
        )

        self.assertEqual(result["correct_count"], 5)

        self.assertEqual(
            result["results"][0].question_id,
            1,
        )


    def test_supported_question_counts(self):

        for count in (5, 10, 15):

            with self.subTest(count=count):

                result = evaluate_quiz(
                    self.make_questions(count),
                    self.make_answers(count),
                )

                self.assertEqual(
                    result["total_questions"],
                    count,
                )

                self.assertEqual(
                    result["score_percentage"],
                    100,
                )


    def test_question_result_details(self):

        result = evaluate_quiz(
            self.make_questions(),
            self.make_answers(),
        )

        first = result["results"][0]

        self.assertEqual(first.question_id, 1)
        self.assertEqual(first.selected_option_index, 1)
        self.assertEqual(first.correct_option_index, 1)
        self.assertTrue(first.is_correct)

        self.assertEqual(
            first.explanation,
            "Explanation 1",
        )

        self.assertEqual(
            first.concept,
            "Python functions",
        )


    def test_incorrect_question_result(self):

        answers = self.make_answers()

        answers[0] = SubmittedAnswer(
            question_id=1,
            selected_option_index=0,
        )

        result = evaluate_quiz(
            self.make_questions(),
            answers,
        )

        first = result["results"][0]

        self.assertFalse(first.is_correct)
        self.assertEqual(first.selected_option_index, 0)
        self.assertEqual(first.correct_option_index, 1)


    def test_build_attempt_response(self):

        quiz = SimpleNamespace(
            id=12,
            title="Python Functions Quiz",
            subject="Python",
            topic="Functions",
            difficulty="beginner",
            questions=self.make_questions(),
        )

        attempt = SimpleNamespace(
            id=1,
            submission_id=(
                "550e8400-e29b-41d4-a716-446655440000"
            ),
            submitted_answers=[
                answer.model_dump()
                for answer in self.make_answers()
            ],
            correct_count=5,
            total_questions=5,
            score_percentage=100.0,
            duration_seconds=120,
            submitted_at=datetime.now(timezone.utc),
        )

        result = build_attempt_response(
            quiz,
            attempt,
        )

        self.assertEqual(result.id, 1)
        self.assertEqual(result.quiz_id, 12)
        self.assertEqual(result.correct_count, 5)
        self.assertEqual(result.incorrect_count, 0)
        self.assertEqual(result.score_percentage, 100)
        self.assertEqual(result.duration_seconds, 120)
        self.assertEqual(len(result.results), 5)


if __name__ == "__main__":
    unittest.main()