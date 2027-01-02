
from dataclasses import dataclass

from google.oauth2 import id_token
from google.auth.transport import requests
from google.auth.exceptions import GoogleAuthError

from app.core.config import GOOGLE_CLIENT_ID


class GoogleAuthenticationError(Exception):
    pass


class GoogleAuthenticationUnavailable(Exception):
    pass


@dataclass(frozen=True)
class GoogleIdentity:

    sub: str
    email: str
    name: str
    email_authoritative: bool


def verify_google_token(
    credential: str
) -> GoogleIdentity:

    if not GOOGLE_CLIENT_ID:

        raise GoogleAuthenticationUnavailable(
            "Google authentication is not configured."
        )

    if not credential or len(credential) > 10000:

        raise GoogleAuthenticationError(
            "Invalid Google credential."
        )

    try:

        claims = id_token.verify_oauth2_token(
            credential,
            requests.Request(),
            GOOGLE_CLIENT_ID,
        )

    except ValueError as error:

        raise GoogleAuthenticationError(
            "Invalid or expired Google credential."
        ) from error

    except GoogleAuthError as error:

        raise GoogleAuthenticationUnavailable(
            "Google authentication is temporarily unavailable."
        ) from error


    sub = claims.get("sub")
    email = claims.get("email")
    name = claims.get("name")


    if (
        not isinstance(sub, str)
        or not sub.strip()
        or len(sub) > 255
    ):

        raise GoogleAuthenticationError(
            "Google account identifier is missing or invalid."
        )


    if (
        not isinstance(email, str)
        or not email.strip()
        or len(email) > 255
    ):

        raise GoogleAuthenticationError(
            "Google account email is missing or invalid."
        )


    if claims.get("email_verified") is not True:

        raise GoogleAuthenticationError(
            "Google account email is not verified."
        )


    email = email.strip().lower()

    hosted_domain = claims.get("hd")

    email_authoritative = (
        email.endswith("@gmail.com")
        or (
            isinstance(hosted_domain, str)
            and bool(hosted_domain.strip())
        )
    )


    if not isinstance(name, str) or not name.strip():

        name = "Learner"


    return GoogleIdentity(
        sub=sub,
        email=email,
        name=name.strip()[:100],
        email_authoritative=email_authoritative,
    )
