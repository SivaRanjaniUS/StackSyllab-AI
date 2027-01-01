
import os

import httpx
from dotenv import load_dotenv

load_dotenv()

BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"


class EmailDeliveryError(Exception):
    pass


async def send_email(
    recipient_email: str,
    recipient_name: str,
    subject: str,
    html_content: str,
) -> None:

    api_key = os.getenv("BREVO_API_KEY")
    sender_email = os.getenv("BREVO_SENDER_EMAIL")
    sender_name = os.getenv(
        "BREVO_SENDER_NAME",
        "StackSyllab AI",
    )

    if not api_key or not sender_email:
        raise EmailDeliveryError(
            "Email service is not configured."
        )

    headers = {
        "api-key": api_key,
        "Content-Type": "application/json",
        "Accept": "application/json",
    }

    payload = {
        "sender": {
            "name": sender_name,
            "email": sender_email,
        },
        "to": [
            {
                "email": recipient_email,
                "name": recipient_name,
            }
        ],
        "subject": subject,
        "htmlContent": html_content,
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                BREVO_API_URL,
                headers=headers,
                json=payload,
            )

            response.raise_for_status()

    except httpx.HTTPStatusError as exc:
        raise EmailDeliveryError(
            f"Email provider returned HTTP "
            f"{exc.response.status_code}."
        ) from exc

    except httpx.RequestError as exc:
        raise EmailDeliveryError(
            "Unable to connect to the email provider."
        ) from exc
