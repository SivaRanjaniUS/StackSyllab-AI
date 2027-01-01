
import asyncio
import os

from app.services.email_service import (
    send_email,
    EmailDeliveryError,
)


async def main():

    recipient_email = os.getenv("BREVO_SENDER_EMAIL")

    if not recipient_email:
        print("Sender email is not configured.")
        return

    html_content = """
    <div style="font-family: Arial, sans-serif;
                max-width: 560px;
                margin: auto;
                padding: 30px;
                background-color: #141310;
                color: #F5F0E6;
                border-radius: 16px;">

        <h1 style="color: #E8B86D;">
            StackSyllab AI
        </h1>

        <p style="color: #B8AFA1;">
            Learn. Practice. Progress.
        </p>

        <hr style="border: 1px solid #39342B;">

        <h2>Email integration successful!</h2>

        <p>
            This is the first test email sent from
            the StackSyllab AI backend using Brevo.
        </p>

        <p>
            Our personalized learning platform is
            one step closer to completion.
        </p>

        <p style="color: #6ECBB7;">
            FastAPI + HTTPX + Brevo
        </p>

        <hr style="border: 1px solid #39342B;">

        <p style="font-size: 12px;
                  color: #B8AFA1;">
            This is a development test email.
            No action is required.
        </p>

    </div>
    """

    try:
        await send_email(
            recipient_email=recipient_email,
            recipient_name="StackSyllab Learner",
            subject="StackSyllab AI - Email Integration Test",
            html_content=html_content,
        )

        print("Email request accepted by Brevo.")
        print("Please check your inbox and spam folder.")

    except EmailDeliveryError as exc:
        print(f"Email delivery failed: {exc}")


if __name__ == "__main__":
    asyncio.run(main())
