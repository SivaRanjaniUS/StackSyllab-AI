from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)

from sqlalchemy.exc import SQLAlchemyError
from app.models.lesson import Lesson
from app.schemas.learning import SavedLessonResponse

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
    response_model=SavedLessonResponse,
)
def generate_lesson(
    data: LearningRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    user_id = current_user.id

    profile = db.scalar(
        select(LearningProfile).where(
            LearningProfile.user_id == user_id
        )
    )

    if profile is None:
        raise HTTPException(
            status_code=409,
            detail="Please complete your learning profile first.",
        )

    profile_data = ProfileRequest.model_validate(
        profile,
        from_attributes=True,
    )

    # Release the database transaction before AI generation
    db.rollback()

    try:
        result = generate_learning_content(
            data,
            profile_data,
        )

    except AIServiceError as error:
        raise HTTPException(
            status_code=503,
            detail=str(error),
        ) from error

    # Validate the generated response
    result = LearningResponse.model_validate(result)

    # Prepare the database record
    saved_lesson = Lesson(
        user_id=user_id,
        subject=result.subject,
        topic=result.topic,
        content_type=result.content_type,
        skill_level=result.skill_level,
        personalized=result.personalized,
        custom_instructions=data.custom_instructions,
        title=result.lesson.title,
        content=result.lesson.model_dump(mode="json"),
        provider=result.provider,
        model=result.model,
        fallback_used=result.fallback_used,
    )

    try:
        db.add(saved_lesson)
        db.commit()
        db.refresh(saved_lesson)

    except SQLAlchemyError as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to save your lesson. Please try again.",
        ) from error

    return SavedLessonResponse(
        **result.model_dump(),
        id=saved_lesson.id,
        created_at=saved_lesson.created_at,
        custom_instructions=saved_lesson.custom_instructions,
    )

@router.get(
    "/lessons/{lesson_id}",
    response_model=SavedLessonResponse,
)
def get_saved_lesson(
    lesson_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):

    lesson = db.scalar(
        select(Lesson).where(
            Lesson.id == lesson_id,
            Lesson.user_id == current_user.id,
        )
    )

    if lesson is None:
        raise HTTPException(
            status_code=404,
            detail="Lesson not found.",
        )

    return SavedLessonResponse(
        id=lesson.id,
        subject=lesson.subject,
        topic=lesson.topic,
        content_type=lesson.content_type,
        skill_level=lesson.skill_level,
        personalized=lesson.personalized,
        provider=lesson.provider,
        model=lesson.model,
        fallback_used=lesson.fallback_used,
        custom_instructions=lesson.custom_instructions,
        lesson=lesson.content,
        created_at=lesson.created_at,
    )