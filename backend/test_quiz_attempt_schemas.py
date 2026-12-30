import unittest

from pydantic import ValidationError

from app.schemas.quiz_attempt import QuizAttemptRequest


class QuizAttemptSchemaTests(unittest.TestCase):

    def valid_payload(self):

        return {
            "submission_id":
                "550e8400-e29b-41d4-a716-446655440000",

            "answers": [
                {
                    "question_id": index,
                    "selected_option_index": 0,
                }
                for index in range(1, 6)
            ],

            "duration_seconds": 120,
        }


    def test_valid_submission(self):

        result = QuizAttemptRequest.model_validate(
            self.valid_payload()
        )

        self.assertEqual(len(result.answers), 5)


    def test_valid_question_counts(self):

        for count in (5, 10, 15):

            with self.subTest(count=count):

                payload = self.valid_payload()

                payload["answers"] = [
                    {
                        "question_id": index,
                        "selected_option_index": 0,
                    }
                    for index in range(1, count + 1)
                ]

                result = QuizAttemptRequest.model_validate(
                    payload
                )

                self.assertEqual(
                    len(result.answers),
                    count,
                )


    def test_invalid_question_count(self):

        payload = self.valid_payload()

        payload["answers"].append({
            "question_id": 6,
            "selected_option_index": 0,
        })

        with self.assertRaises(ValidationError):
            QuizAttemptRequest.model_validate(payload)


    def test_duplicate_question_ids(self):

        payload = self.valid_payload()

        payload["answers"][1]["question_id"] = 1

        with self.assertRaises(ValidationError):
            QuizAttemptRequest.model_validate(payload)


    def test_invalid_option_indexes(self):

        for index in (-1, 4):

            with self.subTest(index=index):

                payload = self.valid_payload()

                payload["answers"][0][
                    "selected_option_index"
                ] = index

                with self.assertRaises(ValidationError):
                    QuizAttemptRequest.model_validate(
                        payload
                    )


    def test_invalid_question_id(self):

        payload = self.valid_payload()

        payload["answers"][0]["question_id"] = 0

        with self.assertRaises(ValidationError):
            QuizAttemptRequest.model_validate(payload)


    def test_negative_duration(self):

        payload = self.valid_payload()

        payload["duration_seconds"] = -10

        with self.assertRaises(ValidationError):
            QuizAttemptRequest.model_validate(payload)


    def test_invalid_submission_id(self):

        payload = self.valid_payload()

        payload["submission_id"] = "invalid-uuid"

        with self.assertRaises(ValidationError):
            QuizAttemptRequest.model_validate(payload)


    def test_unexpected_score_field(self):

        payload = self.valid_payload()

        payload["score_percentage"] = 100

        with self.assertRaises(ValidationError):
            QuizAttemptRequest.model_validate(payload)


    def test_strict_option_index(self):

        payload = self.valid_payload()

        payload["answers"][0][
            "selected_option_index"
        ] = "2"

        with self.assertRaises(ValidationError):
            QuizAttemptRequest.model_validate(payload)


    def test_missing_answers(self):

        payload = self.valid_payload()

        del payload["answers"]

        with self.assertRaises(ValidationError):
            QuizAttemptRequest.model_validate(payload)


    def test_unexpected_answer_field(self):

        payload = self.valid_payload()

        payload["answers"][0]["is_correct"] = True

        with self.assertRaises(ValidationError):
            QuizAttemptRequest.model_validate(payload)


if __name__ == "__main__":
    unittest.main()