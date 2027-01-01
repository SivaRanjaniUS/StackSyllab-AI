
import hashlib
import secrets

from datetime import datetime, timedelta, timezone

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.email_verification_token import (
    EmailVerificationToken,
)


VERIFICATION_TOKEN_EXPIRY_MINUTES = 30


class EmailVerificationError(Exception):
    pass


def hash_token(token: str) -> str:

    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


def invalidate_existing_tokens(
    db: Session,
    user_id: int,
    now: datetime,
) -> None:

    db.execute(
        update(EmailVerificationToken)
        .where(
            EmailVerificationToken.user_id == user_id,
            EmailVerificationToken.used_at.is_(None),
        )
        .values(used_at=now)
    )


def create_verification_token(
    db: Session,
    user_id: int,
) -> str:

    user = db.execute(
        select(User)
        .where(User.id == user_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    ).scalar_one_or_none()

    if user is None or not user.is_active:
        raise EmailVerificationError(
            "Account is unavailable."
        )

    if user.is_email_verified:
        raise EmailVerificationError(
            "Email is already verified."
        )

    now = datetime.now(timezone.utc)

    invalidate_existing_tokens(
        db=db,
        user_id=user.id,
        now=now,
    )

    raw_token = secrets.token_urlsafe(32)

    verification_token = EmailVerificationToken(
        user_id=user.id,
        token_hash=hash_token(raw_token),
        expires_at=now + timedelta(
            minutes=VERIFICATION_TOKEN_EXPIRY_MINUTES
        ),
    )

    db.add(verification_token)
    db.flush()

    return raw_token


def verify_email_token(
    db: Session,
    raw_token: str,
) -> User:

    if not raw_token or len(raw_token) > 256:
        raise EmailVerificationError(
            "Invalid or expired verification link."
        )

    token_hash = hash_token(raw_token)

    user_id = db.execute(
        select(EmailVerificationToken.user_id)
        .where(
            EmailVerificationToken.token_hash == token_hash
        )
    ).scalar_one_or_none()

    if user_id is None:
        raise EmailVerificationError(
            "Invalid or expired verification link."
        )

    user = db.execute(
        select(User)
        .where(User.id == user_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    ).scalar_one_or_none()

    if user is None or not user.is_active:
        raise EmailVerificationError(
            "Invalid or expired verification link."
        )

    verification_token = db.execute(
        select(EmailVerificationToken)
        .where(
            EmailVerificationToken.token_hash == token_hash,
            EmailVerificationToken.user_id == user.id,
        )
        .with_for_update()
        .execution_options(populate_existing=True)
    ).scalar_one_or_none()

    now = datetime.now(timezone.utc)

    if (
        verification_token is None
        or verification_token.used_at is not None
        or verification_token.expires_at <= now
        or user.is_email_verified
    ):
        raise EmailVerificationError(
            "Invalid or expired verification link."
        )

    user.is_email_verified = True

    invalidate_existing_tokens(
        db=db,
        user_id=user.id,
        now=now,
    )

    db.flush()

    return user
