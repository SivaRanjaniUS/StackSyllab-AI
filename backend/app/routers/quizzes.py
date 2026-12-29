import logging

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
)

from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.lesson import Lesson
from app.models.quiz import Quiz
from app.models.learning_profile import LearningProfile

from app.schemas.profile import ProfileRequest

from app.schemas.learning import LearningRequest

from app.schemas.quiz import (
    QuizRequest,
    QuizResponse,
    PublicQuizQuestion,
)

from app.services.quiz_service import (
    generate_quiz_content,
)

from app.services.ai_service import AIServiceError

from pydantic import ValidationError


logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/api/quizzes",
    tags=["Quizzes"],
)


# 1. Construct a safe public quiz response.

def build_quiz_response(quiz: Quiz) -> QuizResponse:

    public_questions = [
        PublicQuizQuestion(
            id=question["id"],
            question=question["question"],
            options=question["options"],
            question_type=question["question_type"],
        )
        for question in quiz.questions
    ]

    return QuizResponse(
        id=quiz.id,
        lesson_id=quiz.lesson_id,
        subject=quiz.subject,
        topic=quiz.topic,
        title=quiz.title,
        difficulty=quiz.difficulty,
        question_count=quiz.question_count,
        question_style=quiz.question_style,
        personalized=quiz.personalized,
        questions=public_questions,
        provider=quiz.provider,
        model=quiz.model,
        fallback_used=quiz.fallback_used,
        created_at=quiz.created_at,
    )


# 2. Generate and save a quiz.

@router.post(
    "/generate",
    response_model=QuizResponse,
    status_code=201,
)
def generate_quiz(
    data: QuizRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    user_id = current_user.id

    lesson_id = None
    lesson_content = None

    # Determine the quiz source.

    if data.lesson_id is not None:

        lesson = db.scalar(
            select(Lesson).where(
                Lesson.id == data.lesson_id,
                Lesson.user_id == user_id,
            )
        )

        if lesson is None:

            raise HTTPException(
                status_code=404,
                detail="Lesson not found.",
            )

        lesson_id = lesson.id
        subject = lesson.subject
        topic = lesson.topic

        lesson_content = dict(lesson.content)

        # Retrieval metadata is not educational content.
        lesson_content.pop(
            "retrieval_metadata",
            None,
        )

    else:

        subject = data.subject
        topic = data.topic

        # Reuse the existing learning catalog validation.
        try:

            LearningRequest(
                subject=subject,
                topic=topic,
            )

        except ValidationError as error:

            raise HTTPException(
                status_code=422,
                detail=(
                    "Please select a supported subject "
                    "and enter a valid topic."
                ),
            ) from error

    # Retrieve the learner's personalization profile.

    profile = db.scalar(
        select(LearningProfile).where(
            LearningProfile.user_id == user_id
        )
    )

    if profile is None:

        raise HTTPException(
            status_code=409,
            detail=(
                "Please complete your learning profile "
                "before generating a quiz."
            ),
        )

    profile_data = ProfileRequest.model_validate(
    profile,
    from_attributes=True,
).model_dump(mode="json")

    # Respect the global personalization preference.

    if not profile_data.get(
        "personalization_enabled",
        True,
    ):

        data = data.model_copy(
            update={"personalize": False}
        )

    # Release the database transaction before
    # making a potentially slow external AI request.

    db.rollback()

    # Generate and validate the quiz.

    try:

        result = generate_quiz_content(
            request=data,
            subject=subject,
            topic=topic,
            profile=profile_data,
            lesson_content=lesson_content,
        )

    except AIServiceError as error:

        raise HTTPException(
            status_code=503,
            detail=str(error),
        ) from error

    # Save the complete quiz, including correct answers.

    try:

        # The original lesson may have been deleted
        # while AI generation was in progress.

        if lesson_id is not None:

            existing_lesson_id = db.scalar(
                select(Lesson.id)
                .where(
                    Lesson.id == lesson_id,
                    Lesson.user_id == user_id,
                )
                .with_for_update()
            )

            if existing_lesson_id is None:
                lesson_id = None

        quiz = Quiz(
            user_id=user_id,
            lesson_id=lesson_id,
            **result,
        )

        db.add(quiz)
        db.flush()
        db.refresh(quiz)

        response = build_quiz_response(quiz)

        db.commit()

    except SQLAlchemyError as error:

        db.rollback()

        logger.exception(
            "Failed to save generated quiz."
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "Your quiz could not be saved. "
                "Please try again."
            ),
        ) from error

    return response


# 3. Retrieve an existing quiz.

@router.get(
    "/{quiz_id}",
    response_model=QuizResponse,
)
def get_quiz(
    quiz_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    quiz = db.scalar(
        select(Quiz).where(
            Quiz.id == quiz_id,
            Quiz.user_id == current_user.id,
        )
    )

    if quiz is None:

        raise HTTPException(
            status_code=404,
            detail="Quiz not found.",
        )

    return build_quiz_response(quiz)