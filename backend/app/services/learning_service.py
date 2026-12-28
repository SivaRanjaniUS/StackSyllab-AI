import re
import logging

from pydantic import ValidationError

from app.schemas.learning import (
    LearningRequest,
    LearningResponse,
    LessonContent,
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


def parse_lesson_content(raw_content: str):

    cleaned_content = raw_content.strip()

    # Remove Markdown fences if present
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
):

    # Step 1: Build personalized prompt
    prompt_data = build_learning_prompt(
        request,
        profile,
    )

    # Step 2: Generate AI content
    ai_result = generate_ai_content(
        prompt=prompt_data["prompt"],
        system_prompt=prompt_data["system_prompt"],
    )

    # Step 3: Validate generated content
    lesson = parse_lesson_content(
        ai_result["content"]
    )

    # Step 4: Return structured response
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
    )