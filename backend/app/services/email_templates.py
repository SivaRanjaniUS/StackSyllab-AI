
import os

from html import escape
from urllib.parse import urlencode

from app.services.email_verification_service import (
    VERIFICATION_TOKEN_EXPIRY_MINUTES,
)


def build_email_template(
    recipient_name: str,
    heading: str,
    introduction: str,
    action_label: str,
    action_url: str,
    expiry_message: str,
    security_message: str,
) -> str:

    safe_name = escape(recipient_name)
    safe_heading = escape(heading)
    safe_introduction = escape(introduction)
    safe_action_label = escape(action_label)
    safe_action_url = escape(action_url, quote=True)
    safe_expiry = escape(expiry_message)
    safe_security = escape(security_message)

    return f"""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport"
              content="width=device-width, initial-scale=1.0">
        <title>StackSyllab AI</title>
    </head>

    <body style="margin:0;
                 padding:20px;
                 background-color:#F2EFE9;
                 font-family:Arial,sans-serif;">

        <div style="max-width:560px;
                    margin:auto;
                    padding:30px;
                    background-color:#141310;
                    color:#F5F0E6;
                    border-radius:16px;">

            <h1 style="color:#E8B86D;
                       margin-bottom:8px;">
                StackSyllab AI
            </h1>

            <p style="color:#B8AFA1;
                      margin-top:0;">
                Learn. Practice. Progress.
            </p>

            <hr style="border:0;
                       border-top:1px solid #39342B;
                       margin:24px 0;">

            <h2 style="color:#F5F0E6;">
                {safe_heading}
            </h2>

            <p style="line-height:1.7;">
                Hi {safe_name},
            </p>

            <p style="line-height:1.7;">
                {safe_introduction}
            </p>

            <div style="text-align:center;
                        margin:32px 0;">

                <a href="{safe_action_url}"
                   style="display:inline-block;
                          background-color:#E8B86D;
                          color:#20170C;
                          padding:15px 28px;
                          border-radius:10px;
                          font-weight:bold;
                          text-decoration:none;">
                    {safe_action_label}
                </a>

            </div>

            <p style="color:#6ECBB7;
                      font-size:14px;
                      line-height:1.6;">
                {safe_expiry}
            </p>

            <p style="color:#B8AFA1;
                      font-size:13px;
                      line-height:1.6;">
                If the button does not work, copy and
                paste this link into your browser:
            </p>

            <p style="font-size:12px;
                      overflow-wrap:anywhere;
                      word-break:break-all;">

                <a href="{safe_action_url}"
                   style="color:#E8B86D;">
                    {safe_action_url}
                </a>

            </p>

            <hr style="border:0;
                       border-top:1px solid #39342B;
                       margin:24px 0;">

            <p style="font-size:12px;
                      color:#B8AFA1;
                      line-height:1.6;">
                {safe_security}
            </p>

            <p style="font-size:12px;
                      color:#B8AFA1;">
                StackSyllab AI |
                Your personalized learning companion
            </p>

        </div>
    </body>
    </html>
    """


def build_verification_email(
    recipient_name: str,
    raw_token: str,
) -> str:

    frontend_url = os.environ["FRONTEND_URL"].rstrip("/")

    query = urlencode({
        "token": raw_token
    })

    verification_url = (
        f"{frontend_url}/verify-email?{query}"
    )

    return build_email_template(
        recipient_name=recipient_name,
        heading="Verify your email address",
        introduction=(
            "Welcome to StackSyllab AI! "
            "Your personalized learning journey starts here. "
            "Please verify your email address to activate "
            "access to your learning workspace."
        ),
        action_label="Verify my email",
        action_url=verification_url,
        expiry_message=(
            f"This verification link expires in "
            f"{VERIFICATION_TOKEN_EXPIRY_MINUTES} minutes."
        ),
        security_message=(
            "If you did not create a StackSyllab AI account, "
            "you can safely ignore this email."
        ),
    )
