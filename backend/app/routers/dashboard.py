from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)

from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.learning_profile import LearningProfile

from app.schemas.dashboard import DashboardResponse

from app.services.dashboard_service import (
    get_dashboard_summary,
)


router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard"],
)


@router.get(
    "/summary",
    response_model=DashboardResponse,
)
def get_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    try:

        profile = db.scalar(
            select(LearningProfile)
            .where(
                LearningProfile.user_id
                == current_user.id
            )
        )

        if profile is None:

            raise HTTPException(
                status_code=409,
                detail=(
                    "Please complete your learning profile."
                ),
            )

        return get_dashboard_summary(
            db=db,
            user_id=current_user.id,
            personalization_enabled=(
                profile.personalization_enabled
            ),
        )

    except SQLAlchemyError as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to retrieve your learning dashboard."
            ),
        ) from error