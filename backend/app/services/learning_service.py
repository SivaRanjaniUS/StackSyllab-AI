import re
import logging

from pydantic import ValidationError

from app.schemas.learning import (
    LearningRequest,
    LearningResponse,
    LessonContent,
    RetrievalMetadata,
)

from app.schemas.profile import ProfileRequest

from app.services.prompt_service import (
    build_learning_prompt,
)

from app.services.ai_service import (
    generate_ai_content,
    AIServiceError,
)


logger = logging.getLogger(__name__)


class InsufficientStudyMaterialError(Exception):
    pass


def parse_lesson_content(raw_content: str):

    cleaned_content = raw_content.strip()

    cleaned_content = re.sub(
        r"\A```(?:json)?\s*",
        "",
        cleaned_content,
        flags=re.IGNORECASE,
    )

    cleaned_content = re.sub(
        r"\s*```\Z",
        "",
        cleaned_content,
    )

    try:

        return LessonContent.model_validate_json(
            cleaned_content
        )

    except ValidationError as error:

        logger.warning(
            "AI lesson validation failed: %s errors",
            error.error_count(),
        )

        raise AIServiceError(
            "The AI returned an invalid lesson format. "
            "Please try generating the lesson again."
        ) from error


def generate_learning_content(
    request: LearningRequest,
    profile: ProfileRequest,
    rag_context: dict | None = None,
    performance_context: list[dict] | None = None,
):

    rag_context = rag_context or {
        "chunks": [],
        "sources": [],
        "rag_used": False,
    }

    if request.knowledge_source == "ai_only":

        rag_context = {
            "chunks": [],
            "sources": [],
            "rag_used": False,
        }

    retrieved_chunks = rag_context["chunks"]

    # Stop document-only generation if retrieval
    # did not find relevant study materials.

    if (
        request.knowledge_source == "documents_only"
        and not retrieved_chunks
    ):

        raise InsufficientStudyMaterialError(
            "No relevant study materials were found "
            "for this topic. Upload relevant PDFs "
            "or choose another knowledge source."
        )

    # Respect both personalization settings.

    if not (
        request.personalize
        and profile.personalization_enabled
    ):

        performance_context = []

    # Step 1: Build the augmented personalized prompt.

    prompt_data = build_learning_prompt(
        request,
        profile,
        retrieved_chunks=retrieved_chunks,
        performance_context=performance_context,
    )

    # Step 2: Generate AI content.

    ai_result = generate_ai_content(
        prompt=prompt_data["prompt"],
        system_prompt=prompt_data["system_prompt"],
    )

    # Step 3: Validate the generated lesson.

    lesson = parse_lesson_content(
        ai_result["content"]
    )

    # Step 4: Construct genuine source metadata.

    retrieval_metadata = RetrievalMetadata(
        knowledge_source=request.knowledge_source,
        rag_used=bool(retrieved_chunks),
        sources=(
            rag_context["sources"]
            if retrieved_chunks
            else []
        ),
    )

    # Step 5: Return structured response.

    return LearningResponse(
        subject=request.subject,
        topic=request.topic,
        content_type=request.content_type,

        skill_level=prompt_data["skill_level"],
        personalized=prompt_data["personalized"],

        provider=ai_result["provider"],
        model=ai_result["model"],
        fallback_used=ai_result["fallback_used"],

        lesson=lesson,
        retrieval_metadata=retrieval_metadata,
    )