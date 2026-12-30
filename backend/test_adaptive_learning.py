import unittest

from unittest.mock import Mock

from app.services.adaptive_learning_service import (
    calculate_accuracy,
    classify_performance,
    recommend_difficulty,
    get_adaptive_difficulty,
)


class TestAdaptiveLearning(unittest.TestCase):

    def test_accuracy(self):

        self.assertEqual(
            calculate_accuracy(3, 5),
            60.0,
        )


    def test_accuracy_rounding(self):

        self.assertEqual(
            calculate_accuracy(2, 3),
            66.67,
        )


    def test_zero_answers(self):

        self.assertEqual(
            calculate_accuracy(0, 0),
            0.0,
        )


    def test_insufficient_data(self):

        self.assertEqual(
            classify_performance(4, 4),
            "insufficient_data",
        )


    def test_revisit(self):

        self.assertEqual(
            classify_performance(2, 5),
            "revisit",
        )


    def test_reinforce(self):

        self.assertEqual(
            classify_performance(3, 5),
            "reinforce",
        )


    def test_challenge(self):

        self.assertEqual(
            classify_performance(4, 5),
            "challenge",
        )


    def test_boundary_50_percent(self):

        self.assertEqual(
            classify_performance(5, 10),
            "reinforce",
        )


    def test_boundary_80_percent(self):

        self.assertEqual(
            classify_performance(8, 10),
            "challenge",
        )


    def test_insufficient_distinct_quizzes(self):

        self.assertEqual(
            recommend_difficulty(
                "beginner", 100, 2
            ),
            "beginner",
        )


    def test_beginner_to_intermediate(self):

        self.assertEqual(
            recommend_difficulty(
                "beginner", 85, 3
            ),
            "intermediate",
        )


    def test_intermediate_to_advanced(self):

        self.assertEqual(
            recommend_difficulty(
                "intermediate", 90, 3
            ),
            "advanced",
        )


    def test_advanced_upper_limit(self):

        self.assertEqual(
            recommend_difficulty(
                "advanced", 100, 3
            ),
            "advanced",
        )


    def test_advanced_to_intermediate(self):

        self.assertEqual(
            recommend_difficulty(
                "advanced", 40, 3
            ),
            "intermediate",
        )


    def test_intermediate_to_beginner(self):

        self.assertEqual(
            recommend_difficulty(
                "intermediate", 30, 3
            ),
            "beginner",
        )


    def test_beginner_lower_limit(self):

        self.assertEqual(
            recommend_difficulty(
                "beginner", 20, 3
            ),
            "beginner",
        )


    def test_maintain_difficulty(self):

        self.assertEqual(
            recommend_difficulty(
                "intermediate", 65, 3
            ),
            "intermediate",
        )


    def test_invalid_difficulty(self):

        with self.assertRaises(ValueError):

            recommend_difficulty(
                "expert", 90, 3
            )


    def test_adaptive_difficulty_no_history(self):

        db = Mock()

        db.scalars.return_value.all.return_value = []

        result = get_adaptive_difficulty(
            db=db,
            user_id=1,
            subject="Python",
            topic="Lists",
            current_difficulty="beginner",
        )

        self.assertEqual(result, "beginner")


    def test_adaptive_difficulty_with_history(self):

        db = Mock()

        db.scalars.return_value.all.return_value = [
            80,
            90,
            100,
        ]

        result = get_adaptive_difficulty(
            db=db,
            user_id=1,
            subject="Python",
            topic="Lists",
            current_difficulty="beginner",
        )

        self.assertEqual(result, "intermediate")


if __name__ == "__main__":

    unittest.main()