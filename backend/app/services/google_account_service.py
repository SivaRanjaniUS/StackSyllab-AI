
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User

from app.core.security import verify_password

from app.services.google_auth_service import (
    GoogleIdentity,
)


class GoogleAccountError(Exception):
    pass


class GoogleLinkRequired(Exception):
    pass


def sign_in_with_google(
    db: Session,
    identity: GoogleIdentity,
) -> User:

    # Find an account already connected to Google.
    user = db.scalar(
        select(User)
        .where(User.google_sub == identity.sub)
        .with_for_update()
        .execution_options(populate_existing=True)
    )

    if user is not None:

        if not user.is_active:
            raise GoogleAccountError(
                "Account is inactive."
            )

        if not user.is_email_verified:
            raise GoogleAccountError(
                "Account email is not verified."
            )

        return user


    # Check whether the email already belongs
    # to an existing StackSyllab AI account.
    existing_user = db.scalar(
        select(User)
        .where(User.email == identity.email)
        .with_for_update()
        .execution_options(populate_existing=True)
    )

    if existing_user is not None:

        if not existing_user.is_active:
            raise GoogleAccountError(
                "Account is inactive."
            )

        if existing_user.google_sub is not None:
            raise GoogleAccountError(
                "Unable to connect this Google account."
            )

        raise GoogleLinkRequired(
            "Confirm your existing account password "
            "to connect your Google account."
        )


    # Google must be authoritative for the email
    # before creating an automatically verified account.
    if not identity.email_authoritative:

        raise GoogleAccountError(
            "Please create an account using email "
            "and password and verify your email first."
        )


    # Create a new Google-only account.
    user = User(
        name=identity.name,
        email=identity.email,
        password_hash=None,
        google_sub=identity.sub,
        is_active=True,
        is_email_verified=True,
    )

    db.add(user)
    db.flush()

    return user


def link_google_account(
    db: Session,
    identity: GoogleIdentity,
    password: str,
) -> User:

    user = db.scalar(
        select(User)
        .where(User.email == identity.email)
        .with_for_update()
        .execution_options(populate_existing=True)
    )

    if (
        user is None
        or not user.is_active
        or not user.password_hash
    ):

        raise GoogleAccountError(
            "Unable to verify your existing account."
        )


    if not verify_password(
        password,
        user.password_hash
    ):

        raise GoogleAccountError(
            "Unable to verify your existing account."
        )


    if not user.is_email_verified:

        raise GoogleAccountError(
            "Please verify your existing email "
            "before connecting your Google account."
        )


    if (
        user.google_sub is not None
        and user.google_sub != identity.sub
    ):

        raise GoogleAccountError(
            "Unable to connect this Google account."
        )


    linked_user = db.scalar(
        select(User).where(
            User.google_sub == identity.sub
        )
    )

    if (
        linked_user is not None
        and linked_user.id != user.id
    ):

        raise GoogleAccountError(
            "Unable to connect this Google account."
        )


    user.google_sub = identity.sub

    db.flush()

    return user
