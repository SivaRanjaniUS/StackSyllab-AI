from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.learning_profile import LearningProfile

from app.schemas.profile import (
    ProfileRequest,
    ProfileResponse
)


router = APIRouter(
    prefix="/api/profile",
    tags=["Learning Profile"]
)


@router.get(
    "/",
    response_model=ProfileResponse | None
)
def get_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.scalar(
        select(LearningProfile).where(
            LearningProfile.user_id == current_user.id
        )
    )

    return profile


@router.put(
    "/",
    response_model=ProfileResponse
)
def save_profile(
    data: ProfileRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.scalar(
        select(LearningProfile).where(
            LearningProfile.user_id == current_user.id
        )
    )

    values = data.model_dump()

    values["teaching_preferences"] = list(
        dict.fromkeys(values["teaching_preferences"])
    )

    if profile is None:
        profile = LearningProfile(
            user_id=current_user.id,
            **values
        )

        db.add(profile)

    else:
        for field, value in values.items():
            setattr(profile, field, value)

    try:
        db.commit()

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to save profile. Please try again."
        )

    db.refresh(profile)

    return profile