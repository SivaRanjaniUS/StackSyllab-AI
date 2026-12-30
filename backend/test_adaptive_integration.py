import unittest

from datetime import datetime, timedelta, timezone
from uuid import uuid4

from sqlalchemy import select

import app.models

from app.core.database import SessionLocal
from app.models.user import User
from app.models.quiz import Quiz
from app.models.quiz_attempt import QuizAttempt

from app.services.adaptive_learning_service import (
    get_adaptive_difficulty,
)


class TestAdaptiveIntegration(unittest.TestCase):

    def setUp(self):

        self.db = SessionLocal()

        # Register cleanup immediately so that it runs
        # even if setup or a test fails.
        self.addCleanup(self.db.close)
        self.addCleanup(self.db.rollback)

        self.user_id = self.db.scalar(
            select(User.id).where(User.id == 2)
        )

        if self.user_id is None:
            self.skipTest("Test user ID 2 was not found.")

        self.subject = "Python"

        self.topic = (
            f"Integration Test {uuid4().hex}"
        )

        self.timestamp = datetime.now(timezone.utc)

        self.attempt_number = 0


    def create_quiz(self, difficulty):

        questions = [
            {
                "id": number,
                "question": f"Test question {number}",
                "options": ["A", "B", "C", "D"],
                "correct_option_index": 0,
                "explanation": "Integration test explanation.",
                "concept": "integration test concept",
                "question_type": "conceptual",
            }
            for number in range(1, 11)
        ]

        quiz = Quiz(
            user_id=self.user_id,
            lesson_id=None,
            subject=self.subject,
            topic=self.topic,
            title="Temporary Integration Test Quiz",
            difficulty=difficulty,
            question_style="conceptual",
            question_count=10,
            personalized=True,
            questions=questions,
            provider="test",
            model="test",
            fallback_used=False,
        )

        self.db.add(quiz)

        self.db.flush()

        return quiz


    def create_attempt(self, quiz, score):

        correct_count = int(score / 10)

        answers = [
            {
                "question_id": number,
                "selected_option_index": (
                    0 if number <= correct_count else 1
                ),
            }
            for number in range(1, 11)
        ]

        self.attempt_number += 1

        attempt = QuizAttempt(
            quiz_id=quiz.id,
            user_id=self.user_id,
            submission_id=str(uuid4()),
            submitted_answers=answers,
            correct_count=correct_count,
            total_questions=10,
            score_percentage=float(score),
            duration_seconds=60,
            submitted_at=(
                self.timestamp
                + timedelta(seconds=self.attempt_number)
            ),
        )

        self.db.add(attempt)

        self.db.flush()

        return attempt


    def create_history(self, difficulty, scores):

        for score in scores:

            quiz = self.create_quiz(difficulty)

            self.create_attempt(quiz, score)


    def get_recommendation(self, difficulty):

        return get_adaptive_difficulty(
            db=self.db,
            user_id=self.user_id,
            subject=self.subject,
            topic=self.topic,
            current_difficulty=difficulty,
        )


    # Test 1: Increase difficulty

    def test_upward_adaptation(self):

        self.create_history(
            "beginner",
            [80, 90, 100],
        )

        result = self.get_recommendation("beginner")

        self.assertEqual(result, "intermediate")


    # Test 2: Reduce difficulty

    def test_downward_adaptation(self):

        self.create_history(
            "intermediate",
            [20, 30, 40],
        )

        result = self.get_recommendation("intermediate")

        self.assertEqual(result, "beginner")


    # Test 3: Maintain difficulty

    def test_maintain_difficulty(self):

        self.create_history(
            "intermediate",
            [60, 70, 80],
        )

        result = self.get_recommendation("intermediate")

        self.assertEqual(result, "intermediate")


    # Test 4: Insufficient distinct quizzes

    def test_insufficient_history(self):

        self.create_history(
            "beginner",
            [90, 100],
        )

        result = self.get_recommendation("beginner")

        self.assertEqual(result, "beginner")


    # Test 5: Repeated attempts must not
    # count as distinct quizzes.

    def test_repeated_attempts(self):

        quiz = self.create_quiz("beginner")

        self.create_attempt(quiz, 80)
        self.create_attempt(quiz, 90)
        self.create_attempt(quiz, 100)

        result = self.get_recommendation("beginner")

        self.assertEqual(result, "beginner")


    # Test 6: Only the first attempt
    # of each quiz must be considered.

    def test_first_attempt_only(self):

        for _ in range(3):

            quiz = self.create_quiz("intermediate")

            self.create_attempt(quiz, 20)

            self.create_attempt(quiz, 100)

        result = self.get_recommendation("intermediate")

        self.assertEqual(result, "beginner")


    # Test 7: Ignore history belonging
    # to another difficulty level.

    def test_difficulty_isolation(self):

        self.create_history(
            "advanced",
            [90, 90, 100],
        )

        result = self.get_recommendation("beginner")

        self.assertEqual(result, "beginner")


    # Test 8: Consider only the latest
    # five eligible distinct quizzes.

    def test_recent_five_quizzes(self):

        self.create_history(
            "beginner",
            [0, 0, 100, 100, 100, 100, 100],
        )

        result = self.get_recommendation("beginner")

        self.assertEqual(result, "intermediate")


    # Test 9: Topic matching must ignore
    # capitalization and surrounding whitespace.

    def test_topic_normalization(self):

        self.create_history(
            "beginner",
            [80, 90, 100],
        )

        result = get_adaptive_difficulty(
            db=self.db,
            user_id=self.user_id,
            subject=self.subject,
            topic=f"  {self.topic.upper()}  ",
            current_difficulty="beginner",
        )

        self.assertEqual(result, "intermediate")


if __name__ == "__main__":

    unittest.main()