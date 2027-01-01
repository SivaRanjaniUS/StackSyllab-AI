
import hashlib
import secrets

from datetime import datetime, timedelta, timezone

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.password_reset_token import PasswordResetToken
from app.core.security import hash_password


PASSWORD_RESET_TOKEN_EXPIRY_MINUTES = 15


class PasswordResetError(Exception):
    pass


def hash_reset_token(token: str) -> str:
    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()


def invalidate_password_reset_tokens(
    db: Session,
    user_id: int,
    now: datetime
) -> None:

    db.execute(
        update(PasswordResetToken)
        .where(
            PasswordResetToken.user_id == user_id,
            PasswordResetToken.used_at.is_(None)
        )
        .values(used_at=now)
    )


def create_password_reset_token(
    db: Session,
    user_id: int
) -> str:

    user = db.execute(
        select(User)
        .where(User.id == user_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    ).scalar_one_or_none()

    if (
        user is None
        or not user.is_active
        or not user.is_email_verified
    ):
        raise PasswordResetError(
            "Account is not eligible for password reset."
        )

    now = datetime.now(timezone.utc)

    invalidate_password_reset_tokens(
        db,
        user.id,
        now
    )

    raw_token = secrets.token_urlsafe(32)

    reset_token = PasswordResetToken(
        user_id=user.id,
        token_hash=hash_reset_token(raw_token),
        expires_at=now + timedelta(
            minutes=PASSWORD_RESET_TOKEN_EXPIRY_MINUTES
        )
    )

    db.add(reset_token)
    db.flush()

    return raw_token


def reset_user_password(
    db: Session,
    raw_token: str,
    new_password: str
) -> User:

    if not raw_token or len(raw_token) > 256:
        raise PasswordResetError(
            "Invalid or expired password reset link."
        )

    if not 8 <= len(new_password) <= 128:
        raise PasswordResetError(
            "Password must contain 8 to 128 characters."
        )

    token_hash = hash_reset_token(raw_token)

    user_id = db.execute(
        select(PasswordResetToken.user_id)
        .where(
            PasswordResetToken.token_hash == token_hash
        )
    ).scalar_one_or_none()

    if user_id is None:
        raise PasswordResetError(
            "Invalid or expired password reset link."
        )

    user = db.execute(
        select(User)
        .where(User.id == user_id)
        .with_for_update()
        .execution_options(populate_existing=True)
    ).scalar_one_or_none()

    if (
        user is None
        or not user.is_active
        or not user.is_email_verified
    ):
        raise PasswordResetError(
            "Invalid or expired password reset link."
        )

    reset_token = db.execute(
        select(PasswordResetToken)
        .where(
            PasswordResetToken.token_hash == token_hash,
            PasswordResetToken.user_id == user.id
        )
        .with_for_update()
        .execution_options(populate_existing=True)
    ).scalar_one_or_none()

    now = datetime.now(timezone.utc)

    if (
        reset_token is None
        or reset_token.used_at is not None
        or reset_token.expires_at <= now
    ):
        raise PasswordResetError(
            "Invalid or expired password reset link."
        )

    user.password_hash = hash_password(new_password)

    user.token_version += 1

    invalidate_password_reset_tokens(
        db,
        user.id,
        now
    )

    db.flush()

    return user
