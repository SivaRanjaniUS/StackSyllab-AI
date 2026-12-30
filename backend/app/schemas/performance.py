from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


RecommendationType = Literal[
    "insufficient_data",
    "revisit",
    "reinforce",
    "challenge",
]


Difficulty = Literal[
    "beginner",
    "intermediate",
    "advanced",
]


class ConceptPerformanceResponse(BaseModel):

    subject: str

    concept: str

    total_answered: int = Field(ge=0)

    correct_answers: int = Field(ge=0)

    accuracy: float = Field(ge=0, le=100)

    recommendation: RecommendationType

    last_practiced_at: datetime


class RecommendationResponse(BaseModel):

    personalization_enabled: bool

    recommendations: list[ConceptPerformanceResponse]


class AdaptiveDifficultyResponse(BaseModel):

    subject: str

    topic: str

    base_difficulty: Difficulty

    recommended_difficulty: Difficulty

    adapted: bool

    personalization_enabled: bool

    reason: str