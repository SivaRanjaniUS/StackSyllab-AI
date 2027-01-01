
import asyncio
import logging

from datetime import datetime, timedelta, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Response,
    status,
)

from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
)

from app.models.user import User

from app.models.email_verification_token import (
    EmailVerificationToken,
)

from app.models.password_reset_token import (
    PasswordResetToken,
)

from app.schemas.auth import (
    RegisterRequest,
    RegisterResponse,
    LoginRequest,
    UserResponse,
    TokenResponse,
    VerifyEmailRequest,
    ResendVerificationRequest,
    MessageResponse,
    UpdateAccountRequest,
    ChangePasswordRequest,
)

from app.schemas.password_reset import (
    ForgotPasswordRequest,
    ResetPasswordRequest,
)

from app.services.email_service import (
    send_email,
    EmailDeliveryError,
)

from app.services.email_templates import (
    build_verification_email,
)

from app.services.email_verification_service import (
    create_verification_token,
    verify_email_token,
    EmailVerificationError,
)

from app.services.password_reset_email import (
    build_password_reset_email,
)

from app.services.password_reset_service import (
    create_password_reset_token,
    reset_user_password,
    invalidate_password_reset_tokens,
    PasswordResetError,
)


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


RESEND_COOLDOWN_SECONDS = 60
MAX_VERIFICATION_EMAILS_PER_HOUR = 5

PASSWORD_RESET_COOLDOWN_SECONDS = 60
MAX_PASSWORD_RESET_EMAILS_PER_HOUR = 5


RESEND_MESSAGE = (
    "If your account requires verification, "
    "a verification email will be sent when available. "
    "Please check your inbox and spam folder."
)


PASSWORD_RESET_MESSAGE = (
    "If an eligible account exists, "
    "a password reset email will be sent. "
    "Please check your inbox and spam folder."
)


# Send verification email
def deliver_verification_email(
    email: str,
    name: str,
    raw_token: str,
) -> bool:

    try:
        html_content = build_verification_email(
            recipient_name=name,
            raw_token=raw_token,
        )

        asyncio.run(
            send_email(
                recipient_email=email,
                recipient_name=name,
                subject="Verify your email - StackSyllab AI",
                html_content=html_content,
            )
        )

        return True

    except (EmailDeliveryError, KeyError):
        logger.warning(
            "Verification email delivery failed."
        )

        return False


# Send password reset email
def deliver_password_reset_email(
    email: str,
    name: str,
    raw_token: str,
) -> bool:

    try:
        html_content = build_password_reset_email(
            recipient_name=name,
            raw_token=raw_token,
        )

        asyncio.run(
            send_email(
                recipient_email=email,
                recipient_name=name,
                subject="Reset your password - StackSyllab AI",
                html_content=html_content,
            )
        )

        return True

    except (EmailDeliveryError, KeyError):
        logger.warning(
            "Password reset email delivery failed."
        )

        return False


# Register account
@router.post(
    "/register",
    response_model=RegisterResponse,
    status_code=status.HTTP_201_CREATED
)
def register(
    data: RegisterRequest,
    db: Session = Depends(get_db)
):

    email = data.email.lower()

    try:
        existing_user = db.scalar(
            select(User).where(User.email == email)
        )

        if existing_user:
            raise HTTPException(
                status_code=409,
                detail="Email is already registered"
            )

        user = User(
            name=data.name,
            email=email,
            password_hash=hash_password(data.password),
            is_email_verified=False,
        )

        db.add(user)
        db.flush()

        raw_token = create_verification_token(
            db=db,
            user_id=user.id,
        )

        user_data = UserResponse.model_validate(user)

        db.commit()

    except HTTPException:
        db.rollback()
        raise

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to register with this email"
        )

    except (SQLAlchemyError, EmailVerificationError):
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to create your account. "
                "Please try again."
            )
        )

    email_sent = deliver_verification_email(
        email=str(user_data.email),
        name=user_data.name,
        raw_token=raw_token,
    )

    if email_sent:
        message = (
            "Account created successfully. "
            "Please check your email to verify your account."
        )
    else:
        message = (
            "Your account has been created, but we "
            "could not send your verification email. "
            "Please request another verification email."
        )

    return RegisterResponse(
        **user_data.model_dump(),
        verification_required=True,
        verification_email_sent=email_sent,
        message=message,
    )


# Login
@router.post(
    "/login",
    response_model=TokenResponse
)
def login(
    data: LoginRequest,
    db: Session = Depends(get_db)
):

    user = db.scalar(
        select(User).where(
            User.email == data.email.lower()
        )
    )

    if not user or not verify_password(
        data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="Account is inactive"
        )

    if not user.is_email_verified:
        raise HTTPException(
            status_code=403,
            detail="Please verify your email before signing in."
        )

    return {
        "access_token": create_access_token(
            user_id=user.id,
            token_version=user.token_version,
        ),
        "token_type": "bearer",
        "user": user
    }


# Verify email
@router.post(
    "/verify-email",
    response_model=MessageResponse
)
def verify_email(
    data: VerifyEmailRequest,
    db: Session = Depends(get_db)
):

    try:
        user = verify_email_token(
            db=db,
            raw_token=data.token,
        )

        if not verify_password(
            data.password,
            user.password_hash,
        ):
            raise EmailVerificationError(
                "Invalid verification details."
            )

        db.commit()

        return MessageResponse(
            message=(
                "Your email has been verified successfully. "
                "You can now sign in to StackSyllab AI."
            )
        )

    except EmailVerificationError:
        db.rollback()

        raise HTTPException(
            status_code=400,
            detail=(
                "Invalid or expired verification link, "
                "or incorrect password."
            )
        )

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to verify your email. "
                "Please try again."
            )
        )


# Resend verification email
@router.post(
    "/resend-verification",
    response_model=MessageResponse
)
def resend_verification(
    data: ResendVerificationRequest,
    db: Session = Depends(get_db)
):

    generic_response = MessageResponse(
        message=RESEND_MESSAGE
    )

    try:
        user = db.scalar(
            select(User)
            .where(User.email == data.email.lower())
            .with_for_update()
            .execution_options(populate_existing=True)
        )

        if (
            user is None
            or not user.is_active
            or user.is_email_verified
        ):
            db.rollback()
            return generic_response

        now = datetime.now(timezone.utc)

        latest_created_at = db.scalar(
            select(
                func.max(
                    EmailVerificationToken.created_at
                )
            ).where(
                EmailVerificationToken.user_id == user.id
            )
        )

        if latest_created_at is not None:

            elapsed_seconds = (
                now - latest_created_at
            ).total_seconds()

            if elapsed_seconds < RESEND_COOLDOWN_SECONDS:
                db.rollback()
                return generic_response

        recent_count = db.scalar(
            select(func.count(EmailVerificationToken.id))
            .where(
                EmailVerificationToken.user_id == user.id,
                EmailVerificationToken.created_at >= (
                    now - timedelta(hours=1)
                ),
            )
        )

        if recent_count >= MAX_VERIFICATION_EMAILS_PER_HOUR:
            db.rollback()
            return generic_response

        raw_token = create_verification_token(
            db=db,
            user_id=user.id,
        )

        recipient_email = user.email
        recipient_name = user.name

        db.commit()

    except EmailVerificationError:
        db.rollback()
        return generic_response

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to process your request. "
                "Please try again later."
            )
        )

    deliver_verification_email(
        email=recipient_email,
        name=recipient_name,
        raw_token=raw_token,
    )

    return generic_response


# Forgot password
@router.post(
    "/forgot-password",
    response_model=MessageResponse
)
def forgot_password(
    data: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):

    generic_response = MessageResponse(
        message=PASSWORD_RESET_MESSAGE
    )

    try:
        user = db.scalar(
            select(User)
            .where(User.email == data.email.lower())
            .with_for_update()
            .execution_options(populate_existing=True)
        )

        if (
            user is None
            or not user.is_active
            or not user.is_email_verified
        ):
            db.rollback()
            return generic_response

        now = datetime.now(timezone.utc)

        latest_created_at = db.scalar(
            select(
                func.max(
                    PasswordResetToken.created_at
                )
            ).where(
                PasswordResetToken.user_id == user.id
            )
        )

        if latest_created_at is not None:

            elapsed_seconds = (
                now - latest_created_at
            ).total_seconds()

            if (
                elapsed_seconds
                < PASSWORD_RESET_COOLDOWN_SECONDS
            ):
                db.rollback()
                return generic_response

        recent_count = db.scalar(
            select(func.count(PasswordResetToken.id))
            .where(
                PasswordResetToken.user_id == user.id,
                PasswordResetToken.created_at >= (
                    now - timedelta(hours=1)
                ),
            )
        )

        if (
            recent_count
            >= MAX_PASSWORD_RESET_EMAILS_PER_HOUR
        ):
            db.rollback()
            return generic_response

        raw_token = create_password_reset_token(
            db=db,
            user_id=user.id,
        )

        recipient_email = user.email
        recipient_name = user.name

        db.commit()

    except PasswordResetError:
        db.rollback()
        return generic_response

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to process your request. "
                "Please try again later."
            )
        )

    deliver_password_reset_email(
        email=recipient_email,
        name=recipient_name,
        raw_token=raw_token,
    )

    return generic_response


# Reset password
@router.post(
    "/reset-password",
    response_model=MessageResponse
)
def reset_password(
    data: ResetPasswordRequest,
    db: Session = Depends(get_db)
):

    try:
        reset_user_password(
            db=db,
            raw_token=data.token,
            new_password=data.new_password,
        )

        db.commit()

        return MessageResponse(
            message=(
                "Password reset successfully. "
                "Please sign in with your new password."
            )
        )

    except PasswordResetError:
        db.rollback()

        raise HTTPException(
            status_code=400,
            detail="Invalid or expired password reset link."
        )

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to reset your password. "
                "Please try again."
            )
        )


# Get current account
@router.get(
    "/me",
    response_model=UserResponse
)
def get_me(
    current_user: User = Depends(get_current_user)
):
    return current_user


# Update account name
@router.patch(
    "/me",
    response_model=UserResponse
)
def update_account(
    data: UpdateAccountRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    try:
        current_user.name = data.name

        db.commit()
        db.refresh(current_user)

        return current_user

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to update your account. "
                "Please try again."
            )
        )


# Change account password
@router.post(
    "/change-password",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response
)
def change_password(
    data: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    try:
        authenticated_version = current_user.token_version

        user = db.scalar(
            select(User)
            .where(User.id == current_user.id)
            .with_for_update()
            .execution_options(populate_existing=True)
        )

        if (
            user is None
            or not user.is_active
            or not user.is_email_verified
        ):
            raise HTTPException(
                status_code=403,
                detail="Account is unavailable"
            )

        if user.token_version != authenticated_version:
            raise HTTPException(
                status_code=401,
                detail="Invalid or expired access token",
                headers={"WWW-Authenticate": "Bearer"}
            )

        if not verify_password(
            data.current_password,
            user.password_hash
        ):
            raise HTTPException(
                status_code=400,
                detail="Current password is incorrect"
            )

        user.password_hash = hash_password(
            data.new_password
        )

        user.token_version += 1

        invalidate_password_reset_tokens(
            db=db,
            user_id=user.id,
            now=datetime.now(timezone.utc),
        )

        db.commit()

        return Response(
            status_code=status.HTTP_204_NO_CONTENT
        )

    except HTTPException:
        db.rollback()
        raise

    except SQLAlchemyError:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to change your password. "
                "Please try again."
            )
        )
