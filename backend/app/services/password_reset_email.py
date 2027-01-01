
import os

from urllib.parse import urlencode

from app.services.email_templates import (
    build_email_template
)

from app.services.password_reset_service import (
    PASSWORD_RESET_TOKEN_EXPIRY_MINUTES
)


def build_password_reset_email(
    recipient_name: str,
    raw_token: str
) -> str:

    frontend_url = os.environ[
        "FRONTEND_URL"
    ].rstrip("/")

    query = urlencode({
        "token": raw_token
    })

    reset_url = (
        f"{frontend_url}/reset-password?{query}"
    )

    return build_email_template(
        recipient_name=recipient_name,

        heading="Reset your password",

        introduction=(
            "Forgot your password? It happens. "
            "We received a request to reset your "
            "StackSyllab AI password. Use the link "
            "below to get back to your learning journey."
        ),

        action_label="Reset my password",

        action_url=reset_url,

        expiry_message=(
            "This password reset link expires in "
            f"{PASSWORD_RESET_TOKEN_EXPIRY_MINUTES} minutes."
        ),

        security_message=(
            "If you did not request a password reset, "
            "you can safely ignore this email. "
            "Your password will remain unchanged."
        )
    )
