from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.learning_profile import LearningProfile

from app.schemas.profile import ProfileRequest

from app.schemas.learning import (
    LearningRequest,
    LearningResponse,
)

from app.constants.learning_catalog import (
    SUBJECT_CATEGORIES,
    CONTENT_TYPES,
    SKILL_LEVELS,
)

from app.services.learning_service import (
    generate_learning_content,
)

from app.services.ai_service import AIServiceError


router = APIRouter(
    prefix="/api/learning",
    tags=["Learning Studio"],
)


@router.get("/catalog")
def get_learning_catalog(
    current_user: User = Depends(get_current_user),
):

    return {
        "subject_categories": SUBJECT_CATEGORIES,
        "content_types": CONTENT_TYPES,
        "skill_levels": SKILL_LEVELS,
    }


@router.post(
    "/generate",
    response_model=LearningResponse,
)
def generate_lesson(
    data: LearningRequest,

    current_user: User = Depends(get_current_user),

    db: Session = Depends(get_db),
):

    # Retrieve the authenticated user's profile
    profile = db.scalar(
        select(LearningProfile).where(
            LearningProfile.user_id == current_user.id
        )
    )

    if profile is None:

        raise HTTPException(
            status_code=409,
            detail="Please complete your learning profile first.",
        )

    # Convert database model into Pydantic model
    profile_data = ProfileRequest.model_validate(
        profile,
        from_attributes=True,
    )

    # Release the database transaction before
    # waiting for the external AI provider
    db.rollback()

    try:

        return generate_learning_content(
            data,
            profile_data,
        )

    except AIServiceError as error:

        raise HTTPException(
            status_code=503,
            detail=str(error),
        ) from error