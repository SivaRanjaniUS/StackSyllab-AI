from typing import Literal
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


SkillLevel = Literal[
    "beginner",
    "intermediate",
    "advanced"
]

TeachingPreference = Literal[
    "code_first",
    "theory_first",
    "storytelling",
    "real_world_examples",
    "step_by_step",
    "interactive_questions"
]

ContentDepth = Literal[
    "concise",
    "balanced",
    "detailed"
]

LearningGoal = Literal[
    "learn_from_scratch",
    "strengthen_fundamentals",
    "interview_preparation",
    "build_projects",
    "revision"
]


class ProfileRequest(BaseModel):
    skill_level: SkillLevel = "beginner"

    teaching_preferences: list[TeachingPreference] = Field(
        default_factory=lambda: [
            "step_by_step",
            "real_world_examples"
        ],
        min_length=1,
        max_length=6
    )

    content_depth: ContentDepth = "balanced"

    learning_goal: LearningGoal = "strengthen_fundamentals"

    session_duration: Literal[15, 30, 60] = 30

    personalization_enabled: bool = True


class ProfileResponse(ProfileRequest):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime