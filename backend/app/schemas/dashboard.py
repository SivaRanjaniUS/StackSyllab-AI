from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.performance import (
    ConceptPerformanceResponse,
)


class DashboardStats(BaseModel):

    lessons_generated: int = Field(ge=0)

    quizzes_completed: int = Field(ge=0)

    average_score: float | None = Field(
        default=None,
        ge=0,
        le=100,
    )

    topics_practiced: int = Field(ge=0)


class RecentLessonResponse(BaseModel):

    id: int

    title: str

    subject: str

    topic: str

    content_type: str

    skill_level: str

    created_at: datetime


class RecentQuizResponse(BaseModel):

    quiz_id: int

    attempt_id: int

    title: str

    subject: str

    topic: str

    difficulty: str

    score_percentage: float = Field(
        ge=0,
        le=100,
    )

    submitted_at: datetime


class DashboardResponse(BaseModel):

    stats: DashboardStats

    recent_lesson: RecentLessonResponse | None = None

    recent_quizzes: list[RecentQuizResponse] = Field(
        default_factory=list,
    )

    personalization_enabled: bool

    recommendations: list[ConceptPerformanceResponse] = Field(
        default_factory=list,
    )