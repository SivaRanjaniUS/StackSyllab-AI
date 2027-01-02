
import unittest

from unittest.mock import patch

from app.services.google_auth_service import (
    verify_google_token,
    GoogleAuthenticationError,
    GoogleAuthenticationUnavailable,
)


class TestGoogleAuthService(unittest.TestCase):

    def setUp(self):

        self.valid_claims = {
            "sub": "google-test-user-123",
            "email": "learner@gmail.com",
            "email_verified": True,
            "name": "Test Learner",
        }

        self.config_patch = patch(
            "app.services.google_auth_service.GOOGLE_CLIENT_ID",
            "test-client-id",
        )

        self.config_patch.start()
        self.addCleanup(self.config_patch.stop)

        self.verifier_patch = patch(
            "app.services.google_auth_service.id_token.verify_oauth2_token"
        )

        self.mock_verifier = self.verifier_patch.start()

        self.addCleanup(self.verifier_patch.stop)

        self.mock_verifier.return_value = self.valid_claims


    def test_valid_google_identity(self):

        identity = verify_google_token("sample-token")

        self.assertEqual(
            identity.sub,
            "google-test-user-123"
        )

        self.assertEqual(
            identity.email,
            "learner@gmail.com"
        )

        self.assertEqual(
            identity.name,
            "Test Learner"
        )

        self.assertTrue(identity.email_authoritative)

        self.assertEqual(
            self.mock_verifier.call_args.args[2],
            "test-client-id"
        )


    def test_invalid_google_token(self):

        self.mock_verifier.side_effect = ValueError(
            "Invalid token"
        )

        with self.assertRaises(GoogleAuthenticationError):

            verify_google_token("invalid-token")


    def test_unverified_email(self):

        self.valid_claims["email_verified"] = False

        with self.assertRaises(GoogleAuthenticationError):

            verify_google_token("sample-token")


    def test_missing_sub(self):

        self.valid_claims.pop("sub")

        with self.assertRaises(GoogleAuthenticationError):

            verify_google_token("sample-token")


    def test_missing_email(self):

        self.valid_claims.pop("email")

        with self.assertRaises(GoogleAuthenticationError):

            verify_google_token("sample-token")


    def test_missing_name(self):

        self.valid_claims.pop("name")

        identity = verify_google_token("sample-token")

        self.assertEqual(identity.name, "Learner")


    def test_email_normalization(self):

        self.valid_claims["email"] = "Learner@GMAIL.COM"

        identity = verify_google_token("sample-token")

        self.assertEqual(
            identity.email,
            "learner@gmail.com"
        )


    def test_empty_token(self):

        with self.assertRaises(GoogleAuthenticationError):

            verify_google_token("")

        self.mock_verifier.assert_not_called()


    def test_oversized_token(self):

        with self.assertRaises(GoogleAuthenticationError):

            verify_google_token("a" * 10001)

        self.mock_verifier.assert_not_called()


    def test_missing_configuration(self):

        with patch(
            "app.services.google_auth_service.GOOGLE_CLIENT_ID",
            "",
        ):

            with self.assertRaises(
                GoogleAuthenticationUnavailable
            ):

                verify_google_token("sample-token")

        self.mock_verifier.assert_not_called()


    def test_third_party_email(self):

        self.valid_claims["email"] = "learner@example.com"

        identity = verify_google_token("sample-token")

        self.assertFalse(identity.email_authoritative)


    def test_google_workspace_email(self):

        self.valid_claims["email"] = "learner@example.com"
        self.valid_claims["hd"] = "example.com"

        identity = verify_google_token("sample-token")

        self.assertTrue(identity.email_authoritative)


if __name__ == "__main__":

    unittest.main()
