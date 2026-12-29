from datetime import datetime
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)


Difficulty = Literal[
    "beginner",
    "intermediate",
    "advanced",
]

DifficultySelection = Literal[
    "automatic",
    "beginner",
    "intermediate",
    "advanced",
]

QuestionStyle = Literal[
    "smart_mix",
    "conceptual",
    "output_prediction",
    "error_identification",
    "scenario_based",
]

QuestionType = Literal[
    "conceptual",
    "output_prediction",
    "error_identification",
    "scenario_based",
]

QuestionCount = Literal[5, 10, 15]


# 1. Incoming quiz generation request

class QuizRequest(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True
    )

    lesson_id: int | None = Field(
        default=None,
        gt=0,
    )

    subject: str | None = Field(
        default=None,
        min_length=2,
        max_length=100,
    )

    topic: str | None = Field(
        default=None,
        min_length=2,
        max_length=200,
    )

    difficulty: DifficultySelection = "automatic"

    question_count: QuestionCount = 5

    question_style: QuestionStyle = "smart_mix"

    personalize: bool = True

    @model_validator(mode="after")
    def validate_quiz_source(self):

        if self.lesson_id is None:
            if not self.subject or not self.topic:
                raise ValueError(
                    "Subject and topic are required "
                    "for an independent quiz."
                )

        return self


# 2. Complete AI-generated question
# Internal backend use only

class GeneratedQuestion(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True
    )

    question: str = Field(min_length=5)

    options: list[str] = Field(
        min_length=4,
        max_length=4,
    )

    correct_option_index: int = Field(
        ge=0,
        le=3,
        strict=True,
    )

    explanation: str = Field(min_length=5)

    concept: str = Field(
        min_length=2,
        max_length=100,
    )

    question_type: QuestionType

    @field_validator("options")
    @classmethod
    def validate_options(cls, options):

        cleaned_options = [
            option.strip()
            for option in options
        ]

        if any(not option for option in cleaned_options):
            raise ValueError(
                "Quiz options cannot be empty."
            )

        normalized_options = [
            option.casefold()
            for option in cleaned_options
        ]

        if len(set(normalized_options)) != 4:
            raise ValueError(
                "Quiz options must be unique."
            )

        return cleaned_options


# 3. Complete structured AI output

class GeneratedQuiz(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True
    )

    title: str = Field(
        min_length=3,
        max_length=200,
    )

    questions: list[GeneratedQuestion] = Field(
        min_length=5,
        max_length=15,
    )

    @model_validator(mode="after")
    def validate_questions(self):

        if len(self.questions) not in (5, 10, 15):
            raise ValueError(
                "A quiz must contain 5, 10 or 15 questions."
            )

        question_texts = [
            " ".join(question.question.split()).casefold()
            for question in self.questions
        ]

        if len(set(question_texts)) != len(question_texts):
            raise ValueError(
                "Quiz questions must be unique."
            )

        return self


# 4. Question returned to the learner
# Correct answer and explanation are excluded

class PublicQuizQuestion(BaseModel):

    id: int

    question: str

    options: list[str]

    question_type: QuestionType


# 5. Quiz API response

class QuizResponse(BaseModel):

    id: int

    lesson_id: int | None

    subject: str

    topic: str

    title: str

    difficulty: Difficulty

    question_count: QuestionCount

    question_style: QuestionStyle

    personalized: bool

    questions: list[PublicQuizQuestion]

    provider: Literal["gemini", "groq"]

    model: str

    fallback_used: bool

    created_at: datetime