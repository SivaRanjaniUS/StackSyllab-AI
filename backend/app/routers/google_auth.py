
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)

from sqlalchemy.exc import (
    IntegrityError,
    SQLAlchemyError,
)

from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import create_access_token

from app.schemas.auth import (
    TokenResponse,
    UserResponse,
)

from app.schemas.google_auth import (
    GoogleLoginRequest,
    GoogleLinkRequest,
)

from app.services.google_auth_service import (
    verify_google_token,
    GoogleAuthenticationError,
    GoogleAuthenticationUnavailable,
)

from app.services.google_account_service import (
    sign_in_with_google,
    link_google_account,
    GoogleAccountError,
    GoogleLinkRequired,
)


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"],
)


def get_verified_identity(credential: str):

    try:

        return verify_google_token(credential)

    except GoogleAuthenticationError:

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired Google credential.",
        )

    except GoogleAuthenticationUnavailable:

        raise HTTPException(
            status_code=503,
            detail=(
                "Google sign-in is temporarily unavailable. "
                "Please try again."
            ),
        )


def build_token_response(user):

    return TokenResponse(
        access_token=create_access_token(
            user_id=user.id,
            token_version=user.token_version,
        ),
        token_type="bearer",
        user=UserResponse.model_validate(user),
    )


@router.post(
    "/google",
    response_model=TokenResponse,
)
def google_login(
    data: GoogleLoginRequest,
    db: Session = Depends(get_db),
):

    identity = get_verified_identity(data.credential)

    try:

        user = sign_in_with_google(
            db=db,
            identity=identity,
        )

        response = build_token_response(user)

        db.commit()

        return response

    except GoogleLinkRequired:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="GOOGLE_LINK_REQUIRED",
        )

    except GoogleAccountError as error:

        db.rollback()

        raise HTTPException(
            status_code=403,
            detail=str(error),
        )

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail=(
                "Unable to complete Google sign-in. "
                "Please try again."
            ),
        )

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to complete Google sign-in.",
        )


@router.post(
    "/google/link",
    response_model=TokenResponse,
)
def google_link(
    data: GoogleLinkRequest,
    db: Session = Depends(get_db),
):

    identity = get_verified_identity(data.credential)

    try:

        user = link_google_account(
            db=db,
            identity=identity,
            password=data.password,
        )

        response = build_token_response(user)

        db.commit()

        return response

    except GoogleAccountError as error:

        db.rollback()

        raise HTTPException(
            status_code=403,
            detail=str(error),
        )

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail=(
                "Unable to connect your Google account. "
                "Please try again."
            ),
        )

    except SQLAlchemyError:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to connect your Google account.",
        )
