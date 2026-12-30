from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
)

from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.learning_profile import LearningProfile

from app.schemas.performance import (
    ConceptPerformanceResponse,
    RecommendationResponse,
    AdaptiveDifficultyResponse,
)

from app.services.adaptive_learning_service import (
    get_concept_performance,
    get_learning_recommendations,
    get_adaptive_difficulty,
)


router = APIRouter(
    prefix="/api/performance",
    tags=["Learning Performance"],
)


# Retrieve the current learner's profile

def get_learner_profile(
    db: Session,
    user_id: int,
):

    profile = db.scalar(
        select(LearningProfile).where(
            LearningProfile.user_id == user_id
        )
    )

    if profile is None:

        raise HTTPException(
            status_code=409,
            detail="Please complete your learning profile.",
        )

    return profile


# Retrieve concept performance

@router.get(
    "/concepts",
    response_model=list[ConceptPerformanceResponse],
)
def get_performance(
    subject: str | None = Query(
        default=None,
        min_length=2,
        max_length=100,
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    try:

        return get_concept_performance(
            db=db,
            user_id=current_user.id,
            subject=subject.strip() if subject else None,
        )

    except SQLAlchemyError as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve your learning performance.",
        ) from error


# Retrieve personalized learning recommendations

@router.get(
    "/recommendations",
    response_model=RecommendationResponse,
)
def get_recommendations(
    subject: str | None = Query(
        default=None,
        min_length=2,
        max_length=100,
    ),
    limit: int = Query(
        default=5,
        ge=1,
        le=20,
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    try:

        profile = get_learner_profile(
            db,
            current_user.id,
        )

        if not profile.personalization_enabled:

            return {
                "personalization_enabled": False,
                "recommendations": [],
            }

        recommendations = get_learning_recommendations(
            db=db,
            user_id=current_user.id,
            subject=subject.strip() if subject else None,
            limit=limit,
        )

        return {
            "personalization_enabled": True,
            "recommendations": recommendations,
        }

    except SQLAlchemyError as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve your recommendations.",
        ) from error


# Retrieve recommended difficulty for a topic

@router.get(
    "/difficulty",
    response_model=AdaptiveDifficultyResponse,
)
def get_recommended_difficulty(
    subject: str = Query(
        min_length=2,
        max_length=100,
    ),
    topic: str = Query(
        min_length=2,
        max_length=200,
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    subject = subject.strip()
    topic = topic.strip()

    if len(subject) < 2 or len(topic) < 2:

        raise HTTPException(
            status_code=422,
            detail="Please provide a valid subject and topic.",
        )

    try:

        profile = get_learner_profile(
            db,
            current_user.id,
        )

        personalized = profile.personalization_enabled

        base_difficulty = (
            profile.skill_level
            if personalized
            else "beginner"
        )

        recommended_difficulty = base_difficulty

        if personalized:

            recommended_difficulty = get_adaptive_difficulty(
                db=db,
                user_id=current_user.id,
                subject=subject,
                topic=topic,
                current_difficulty=base_difficulty,
            )

        adapted = recommended_difficulty != base_difficulty

        if not personalized:

            reason = (
                "Personalization is disabled. "
                "The default difficulty is used."
            )

        elif adapted:

            reason = (
                "Recommended based on your recent "
                "quiz performance for this topic."
            )

        else:

            reason = (
                "Your current learning level is recommended "
                "based on the available practice history."
            )

        return {

            "subject": subject,

            "topic": topic,

            "base_difficulty": base_difficulty,

            "recommended_difficulty":
                recommended_difficulty,

            "adapted": adapted,

            "personalization_enabled": personalized,

            "reason": reason,

        }

    except SQLAlchemyError as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to determine your recommended difficulty.",
        ) from error