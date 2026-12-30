from datetime import datetime
from uuid import UUID

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator,
)

from app.schemas.quiz import Difficulty, QuestionType


# Individual submitted answer

class SubmittedAnswer(BaseModel):

    model_config = ConfigDict(extra="forbid")

    question_id: int = Field(gt=0, strict=True)

    selected_option_index: int = Field(
        ge=0,
        le=3,
        strict=True,
    )


# Quiz submission request

class QuizAttemptRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    submission_id: UUID

    answers: list[SubmittedAnswer] = Field(
        min_length=5,
        max_length=15,
    )

    duration_seconds: int = Field(
        ge=0,
        le=2147483647,
        strict=True,
    )

    @model_validator(mode="after")
    def validate_answers(self):

        if len(self.answers) not in (5, 10, 15):
            raise ValueError(
                "Submit exactly 5, 10 or 15 answers."
            )

        question_ids = [
            answer.question_id
            for answer in self.answers
        ]

        if len(question_ids) != len(set(question_ids)):
            raise ValueError(
                "Duplicate question IDs are not allowed."
            )

        return self


# Evaluated individual question

class QuestionResult(BaseModel):

    question_id: int

    question: str

    options: list[str]

    selected_option_index: int

    correct_option_index: int

    is_correct: bool

    explanation: str

    concept: str

    question_type: QuestionType


# Complete quiz attempt result

class QuizAttemptResponse(BaseModel):

    id: int

    quiz_id: int

    submission_id: UUID

    title: str

    subject: str

    topic: str

    difficulty: Difficulty

    correct_count: int

    incorrect_count: int

    total_questions: int

    score_percentage: float

    duration_seconds: int

    submitted_at: datetime

    results: list[QuestionResult]