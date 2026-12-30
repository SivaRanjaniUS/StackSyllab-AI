import unittest

from unittest.mock import Mock

from app.services.concept_performance_service import (
    normalize_concept,
    aggregate_concept_performance,
    update_concept_performance,
)


class TestConceptPerformance(unittest.TestCase):

    def setUp(self):

        self.questions = [

            {
                "id": 1,
                "concept": "Lists",
                "correct_option_index": 0,
            },

            {
                "id": 2,
                "concept": "Lists",
                "correct_option_index": 2,
            },

            {
                "id": 3,
                "concept": "Tuples",
                "correct_option_index": 1,
            },

        ]


    def test_normalize_lowercase(self):

        self.assertEqual(
            normalize_concept("Python Lists"),
            "python lists",
        )


    def test_normalize_whitespace(self):

        self.assertEqual(
            normalize_concept("  Data   Types  "),
            "data types",
        )


    def test_normalize_empty_string(self):

        self.assertEqual(
            normalize_concept("   "),
            "",
        )


    def test_all_correct_answers(self):

        result = aggregate_concept_performance(
            self.questions,
            {1: 0, 2: 2, 3: 1},
        )

        self.assertEqual(
            result["lists"],
            {
                "total_answered": 2,
                "correct_answers": 2,
            },
        )

        self.assertEqual(
            result["tuples"]["correct_answers"],
            1,
        )


    def test_all_incorrect_answers(self):

        result = aggregate_concept_performance(
            self.questions,
            {1: 1, 2: 0, 3: 3},
        )

        self.assertEqual(
            result["lists"]["correct_answers"],
            0,
        )

        self.assertEqual(
            result["tuples"]["correct_answers"],
            0,
        )


    def test_mixed_answers(self):

        result = aggregate_concept_performance(
            self.questions,
            {1: 0, 2: 1, 3: 1},
        )

        self.assertEqual(
            result["lists"],
            {
                "total_answered": 2,
                "correct_answers": 1,
            },
        )


    def test_unanswered_questions_skipped(self):

        result = aggregate_concept_performance(
            self.questions,
            {1: 0},
        )

        self.assertEqual(
            result["lists"]["total_answered"],
            1,
        )

        self.assertNotIn("tuples", result)


    def test_empty_answers(self):

        result = aggregate_concept_performance(
            self.questions,
            {},
        )

        self.assertEqual(result, {})


    def test_empty_questions(self):

        result = aggregate_concept_performance(
            [],
            {},
        )

        self.assertEqual(result, {})


    def test_concept_variations_grouped(self):

        questions = [

            {
                "id": 1,
                "concept": " Lists ",
                "correct_option_index": 0,
            },

            {
                "id": 2,
                "concept": "LISTS",
                "correct_option_index": 1,
            },

        ]

        result = aggregate_concept_performance(
            questions,
            {1: 0, 2: 1},
        )

        self.assertEqual(len(result), 1)

        self.assertEqual(
            result["lists"]["total_answered"],
            2,
        )


    def test_blank_concept_rejected(self):

        questions = [

            {
                "id": 1,
                "concept": "   ",
                "correct_option_index": 0,
            },

        ]

        with self.assertRaises(ValueError):

            aggregate_concept_performance(
                questions,
                {1: 0},
            )


    def test_database_update_per_concept(self):

        db = Mock()

        update_concept_performance(
            db=db,
            user_id=1,
            subject="Python",
            questions=self.questions,
            submitted_answers={1: 0, 2: 2, 3: 1},
        )

        self.assertEqual(
            db.execute.call_count,
            2,
        )

        db.commit.assert_not_called()

        db.rollback.assert_not_called()


    def test_no_database_update_for_empty_answers(self):

        db = Mock()

        update_concept_performance(
            db=db,
            user_id=1,
            subject="Python",
            questions=self.questions,
            submitted_answers={},
        )

        db.execute.assert_not_called()

        db.commit.assert_not_called()


if __name__ == "__main__":

    unittest.main()