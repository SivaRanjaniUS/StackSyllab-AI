import logging

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)

from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.lesson import Lesson
from app.models.learning_profile import LearningProfile

from app.schemas.profile import ProfileRequest

from app.schemas.learning import (
    LearningRequest,
    LearningResponse,
    SavedLessonResponse,
    RetrievalMetadata,
)

from app.constants.learning_catalog import (
    SUBJECT_CATEGORIES,
    CONTENT_TYPES,
    SKILL_LEVELS,
)

from app.services.learning_service import (
    generate_learning_content,
    InsufficientStudyMaterialError,
)

from app.services.rag_service import (
    get_learning_context,
)

from app.services.adaptive_learning_service import (
    get_learning_recommendations,
)

from app.services.ai_service import AIServiceError


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/api/learning",
    tags=["Learning Studio"],
)


# Generic historical labels should not influence
# adaptive lesson generation.

GENERIC_CONCEPT_LABELS = {
    "error",
    "errors",
    "output",
    "syntax",
    "code",
    "question",
    "logic",
    "basics",
    "concept",
    "general",
    "image",
    "head",
    "navigation",
    "output prediction",
    "error identification",
    "scenario based",
    "scenario-based",
    "scenario-based question",
    "conceptual",
}


MAX_PERFORMANCE_CONCEPTS = 5


# Retrieve suitable learner performance context.

def get_lesson_performance_context(
    db: Session,
    user_id: int,
    subject: str,
) -> list[dict]:

    recommendations = get_learning_recommendations(
        db=db,
        user_id=user_id,
        subject=subject,
        limit=20,
    )

    performance_context = []

    for item in recommendations:

        concept = " ".join(
            item["concept"].split()
        )

        if not concept:
            continue

        if concept.casefold() in GENERIC_CONCEPT_LABELS:
            continue

        performance_context.append({

            "concept": concept,

            "total_answered":
                item["total_answered"],

            "accuracy":
                item["accuracy"],

            "recommendation":
                item["recommendation"],
        })

        if (
            len(performance_context)
            >= MAX_PERFORMANCE_CONCEPTS
        ):
            break

    return performance_context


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

    # Retrieve learner performance only when
    # both personalization settings are enabled.

    performance_context = []

    if (
        data.personalize
        and profile_data.personalization_enabled
    ):

        try:

            performance_context = (
                get_lesson_performance_context(
                    db=db,
                    user_id=user_id,
                    subject=data.subject,
                )
            )

        except SQLAlchemyError:

            db.rollback()

            logger.exception(
                "Unable to retrieve lesson performance context."
            )

            # Adaptive personalization is optional.
            # Continue with profile-based personalization.

            performance_context = []

    # Retrieve authorized study materials.

    try:

        rag_context = get_learning_context(
            db=db,
            user_id=user_id,
            subject=data.subject,
            topic=data.topic,
            knowledge_source=data.knowledge_source,
        )

    except Exception as error:

        db.rollback()

        logger.exception(
            "Study material retrieval failed"
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "Study material retrieval is temporarily "
                "unavailable. Please try again or select "
                "AI knowledge only."
            ),
        ) from error

    # Release the database transaction before AI generation.

    db.rollback()

    try:

        result = generate_learning_content(
            data,
            profile_data,
            rag_context=rag_context,
            performance_context=performance_context,
        )

    except InsufficientStudyMaterialError as error:

        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    except AIServiceError as error:

        raise HTTPException(
            status_code=503,
            detail=str(error),
        ) from error

    result = LearningResponse.model_validate(result)

    # Store lesson content and retrieval metadata
    # together in our existing JSONB column.

    stored_content = result.lesson.model_dump(
        mode="json"
    )

    stored_content["retrieval_metadata"] = (
        result.retrieval_metadata.model_dump(
            mode="json"
        )
    )

    saved_lesson = Lesson(
        user_id=user_id,
        subject=result.subject,
        topic=result.topic,
        content_type=result.content_type,
        skill_level=result.skill_level,
        personalized=result.personalized,
        custom_instructions=data.custom_instructions,
        title=result.lesson.title,
        content=stored_content,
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

    # Copy the JSON so that the original
    # database object is not modified.

    stored_content = dict(lesson.content)

    metadata = stored_content.pop(
        "retrieval_metadata",
        None,
    )

    retrieval_metadata = (
        RetrievalMetadata.model_validate(metadata)
        if metadata is not None
        else RetrievalMetadata()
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
        lesson=stored_content,
        retrieval_metadata=retrieval_metadata,
        created_at=lesson.created_at,
    )