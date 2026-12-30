import re
import logging

from pydantic import ValidationError

from app.schemas.quiz import (
    QuizRequest,
    GeneratedQuiz,
    Difficulty,
)

from app.services.quiz_prompt_service import (
    build_quiz_prompt,
)

from app.services.ai_service import (
    generate_ai_content,
    AIServiceError,
)


logger = logging.getLogger(__name__)


# 1. Resolve the actual quiz difficulty

def resolve_quiz_difficulty(
    request: QuizRequest,
    profile: dict | None = None,
    adaptive_difficulty: Difficulty | None = None,
) -> Difficulty:

    # Explicit learner selection takes priority.

    if request.difficulty != "automatic":
        return request.difficulty

    # Use adaptive difficulty or profile difficulty
    # only when personalization is enabled.

    if (
        request.personalize
        and profile
        and profile.get("personalization_enabled", True)
    ):

        if adaptive_difficulty in (
            "beginner",
            "intermediate",
            "advanced",
        ):
            return adaptive_difficulty

        skill_level = profile.get("skill_level")

        if skill_level in (
            "beginner",
            "intermediate",
            "advanced",
        ):
            return skill_level

    # Default difficulty.

    return "beginner"


# 2. Parse and validate AI-generated quiz content

def parse_quiz_content(
    raw_content: str,
    request: QuizRequest,
) -> GeneratedQuiz:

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

        quiz = GeneratedQuiz.model_validate_json(
            cleaned_content
        )

    except ValidationError as error:

        logger.warning(
            "AI quiz validation failed: %s errors",
            error.error_count(),
        )

        raise AIServiceError(
            "We couldn't prepare your quiz correctly. "
            "Please try generating it again."
        ) from error

    # Ensure the requested question count is respected.

    if len(quiz.questions) != request.question_count:

        logger.warning(
            "Quiz question count mismatch: "
            "expected %s, received %s",
            request.question_count,
            len(quiz.questions),
        )

        raise AIServiceError(
            "Your quiz was incomplete. "
            "Please try generating it again."
        )

    # Enforce the selected question style.

    if request.question_style != "smart_mix":

        if any(
            question.question_type
            != request.question_style
            for question in quiz.questions
        ):

            logger.warning(
                "AI returned unexpected question types."
            )

            raise AIServiceError(
                "Your quiz didn't match the selected "
                "question style. Please try again."
            )

    return quiz


# 3. Generate the complete quiz

def generate_quiz_content(
    request: QuizRequest,
    subject: str,
    topic: str,
    profile: dict | None = None,
    lesson_content: dict | None = None,
    adaptive_difficulty: Difficulty | None = None,
    existing_concepts: list[str] | None = None,
) -> dict:

    # Resolve difficulty.

    difficulty = resolve_quiz_difficulty(
        request=request,
        profile=profile,
        adaptive_difficulty=adaptive_difficulty,
    )

    # Build the personalized prompt.

    prompt_data = build_quiz_prompt(
        request=request,
        subject=subject,
        topic=topic,
        difficulty=difficulty,
        profile=profile,
        lesson_content=lesson_content,
        existing_concepts=existing_concepts,
    )

    # Reuse the existing Gemini/Groq service.

    ai_result = generate_ai_content(
        prompt=prompt_data["prompt"],
        system_prompt=prompt_data["system_prompt"],
    )

    # Validate the generated quiz.

    quiz = parse_quiz_content(
        raw_content=ai_result["content"],
        request=request,
    )

    # Assign question IDs on the backend.

    questions = []

    for index, question in enumerate(
        quiz.questions,
        start=1,
    ):

        question_data = question.model_dump(
            mode="json"
        )

        question_data["id"] = index

        questions.append(question_data)

    # Return complete internal quiz data.
    # This dictionary must not be sent directly
    # to the frontend.

    return {
        "subject": subject,
        "topic": topic,
        "title": quiz.title,
        "difficulty": difficulty,
        "question_count": request.question_count,
        "question_style": request.question_style,
        "personalized": prompt_data["personalized"],
        "questions": questions,
        "provider": ai_result["provider"],
        "model": ai_result["model"],
        "fallback_used": ai_result["fallback_used"],
    }