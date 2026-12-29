from typing import Literal
from datetime import datetime

from pydantic import (
    BaseModel,
    Field,
    field_validator,
    ConfigDict,
)

from app.constants.learning_catalog import (
    SUPPORTED_SUBJECTS,
    CONTENT_TYPES,
)

from app.schemas.profile import SkillLevel


KnowledgeSource = Literal[
    "automatic",
    "ai_only",
    "documents_only",
]


class LearningRequest(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True
    )

    subject: str

    topic: str = Field(
        min_length=2,
        max_length=200,
    )

    content_type: str = "explanation"

    skill_level: SkillLevel | None = None

    personalize: bool = True

    knowledge_source: KnowledgeSource = "automatic"

    custom_instructions: str = Field(
        default="",
        max_length=500,
    )

    @field_validator("subject")
    @classmethod
    def validate_subject(cls, value):

        if value not in SUPPORTED_SUBJECTS:
            raise ValueError("Unsupported subject")

        return value

    @field_validator("content_type")
    @classmethod
    def validate_content_type(cls, value):

        if value not in CONTENT_TYPES:
            raise ValueError("Unsupported content type")

        return value


class CodeExample(BaseModel):

    title: str
    language: str
    code: str
    expected_output: str = ""
    explanation: str


class LessonSection(BaseModel):

    heading: str
    content: str

    code_examples: list[CodeExample] = Field(
        default_factory=list
    )


class SelfCheckQuestion(BaseModel):

    question: str
    answer: str


class LessonContent(BaseModel):

    title: str
    introduction: str

    learning_objectives: list[str] = Field(
        min_length=1
    )

    sections: list[LessonSection] = Field(
        min_length=1
    )

    common_mistakes: list[str] = Field(
        default_factory=list
    )

    key_takeaways: list[str] = Field(
        min_length=1
    )

    self_check_questions: list[SelfCheckQuestion] = Field(
        default_factory=list
    )

    interview_questions: list[SelfCheckQuestion] = Field(
        default_factory=list
    )


class DocumentSource(BaseModel):

    document_id: int
    filename: str
    page: int = Field(ge=1)


class RetrievalMetadata(BaseModel):

    knowledge_source: KnowledgeSource = "ai_only"

    rag_used: bool = False

    sources: list[DocumentSource] = Field(
        default_factory=list
    )


class LearningResponse(BaseModel):

    subject: str
    topic: str
    content_type: str

    skill_level: SkillLevel
    personalized: bool

    provider: Literal["gemini", "groq"]
    model: str
    fallback_used: bool

    lesson: LessonContent

    retrieval_metadata: RetrievalMetadata = Field(
        default_factory=RetrievalMetadata
    )


class SavedLessonResponse(LearningResponse):

    id: int
    created_at: datetime
    custom_instructions: str = ""