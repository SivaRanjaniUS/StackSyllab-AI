
import unittest

from unittest.mock import patch

from app.services.password_reset_email import (
    build_password_reset_email
)


class PasswordResetEmailTests(unittest.TestCase):

    @patch.dict(
        "os.environ",
        {"FRONTEND_URL": "http://localhost:5173"}
    )
    def test_password_reset_template(self):

        html = build_password_reset_email(
            recipient_name="Test Learner",
            raw_token="sample-reset-token"
        )

        self.assertIn("Test Learner", html)

        self.assertIn("StackSyllab AI", html)

        self.assertIn("Reset your password", html)

        self.assertIn("Reset my password", html)

        self.assertIn(
            "http://localhost:5173/reset-password"
            "?token=sample-reset-token",
            html
        )

        self.assertIn("15 minutes", html)

        self.assertIn(
            "Your password will remain unchanged.",
            html
        )

    @patch.dict(
        "os.environ",
        {"FRONTEND_URL": "http://localhost:5173"}
    )
    def test_recipient_name_escaping(self):

        html = build_password_reset_email(
            recipient_name="<script>alert(1)</script>",
            raw_token="sample-reset-token"
        )

        self.assertNotIn(
            "<script>alert(1)</script>",
            html
        )

        self.assertIn(
            "&lt;script&gt;",
            html
        )

    @patch.dict(
        "os.environ",
        {"FRONTEND_URL": "http://localhost:5173/"}
    )
    def test_frontend_url_trailing_slash(self):

        html = build_password_reset_email(
            recipient_name="Test Learner",
            raw_token="sample-reset-token"
        )

        self.assertIn(
            "http://localhost:5173/reset-password"
            "?token=sample-reset-token",
            html
        )

        self.assertNotIn(
            "localhost:5173//reset-password",
            html
        )


if __name__ == "__main__":
    unittest.main()
