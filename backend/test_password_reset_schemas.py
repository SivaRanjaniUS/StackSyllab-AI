
import unittest

from pydantic import ValidationError

from app.schemas.password_reset import (
    ForgotPasswordRequest,
    ResetPasswordRequest
)


class PasswordResetSchemaTests(unittest.TestCase):

    def test_valid_email(self):
        data = ForgotPasswordRequest(
            email="learner@example.com"
        )

        self.assertEqual(
            data.email,
            "learner@example.com"
        )

    def test_invalid_email(self):
        with self.assertRaises(ValidationError):
            ForgotPasswordRequest(
                email="invalid-email"
            )

    def test_valid_reset_request(self):
        data = ResetPasswordRequest(
            token="sample-reset-token",
            new_password="ExamplePassword123"
        )

        self.assertEqual(
            data.new_password,
            "ExamplePassword123"
        )

    def test_empty_token(self):
        with self.assertRaises(ValidationError):
            ResetPasswordRequest(
                token="",
                new_password="ExamplePassword123"
            )

    def test_oversized_token(self):
        with self.assertRaises(ValidationError):
            ResetPasswordRequest(
                token="a" * 257,
                new_password="ExamplePassword123"
            )

    def test_short_password(self):
        with self.assertRaises(ValidationError):
            ResetPasswordRequest(
                token="sample-reset-token",
                new_password="1234567"
            )

    def test_oversized_password(self):
        with self.assertRaises(ValidationError):
            ResetPasswordRequest(
                token="sample-reset-token",
                new_password="a" * 129
            )


if __name__ == "__main__":
    unittest.main()
