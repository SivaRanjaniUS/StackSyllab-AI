from datetime import datetime

from pydantic import BaseModel, Field


class SavedLessonSummary(BaseModel):

    id: int

    title: str

    subject: str

    topic: str

    content_type: str

    skill_level: str

    personalized: bool

    created_at: datetime


class SavedQuizSummary(BaseModel):

    id: int

    lesson_id: int | None = None

    title: str

    subject: str

    topic: str

    difficulty: str

    question_count: int

    created_at: datetime

    attempt_count: int = Field(default=0, ge=0)

    latest_attempt_id: int | None = None

    latest_score: float | None = Field(
        default=None,
        ge=0,
        le=100,
    )

    latest_attempt_at: datetime | None = None