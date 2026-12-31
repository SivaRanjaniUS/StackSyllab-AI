from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Response,
    status,
)

from sqlalchemy import select, func
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.lesson import Lesson
from app.models.quiz import Quiz
from app.models.quiz_attempt import QuizAttempt

from app.schemas.my_learning import (
    SavedLessonSummary,
    SavedQuizSummary,
)


router = APIRouter(
    prefix="/api/my-learning",
    tags=["My Learning"],
)


# 1. Retrieve all saved lessons.

@router.get(
    "/lessons",
    response_model=list[SavedLessonSummary],
)
def get_saved_lessons(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    try:

        lessons = db.execute(

            select(
                Lesson.id,
                Lesson.title,
                Lesson.subject,
                Lesson.topic,
                Lesson.content_type,
                Lesson.skill_level,
                Lesson.personalized,
                Lesson.created_at,
            )

            .where(
                Lesson.user_id == current_user.id
            )

            .order_by(
                Lesson.created_at.desc(),
                Lesson.id.desc(),
            )

        ).mappings().all()

        return [
            SavedLessonSummary(**lesson)
            for lesson in lessons
        ]

    except SQLAlchemyError as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve your saved lessons.",
        ) from error


# 2. Delete a saved lesson.

@router.delete(
    "/lessons/{lesson_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
)
def delete_saved_lesson(
    lesson_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    try:

        lesson = db.scalar(

            select(Lesson)

            .where(
                Lesson.id == lesson_id,
                Lesson.user_id == current_user.id,
            )

            .with_for_update()

        )

        if lesson is None:

            raise HTTPException(
                status_code=404,
                detail="Lesson not found.",
            )

        db.delete(lesson)

        db.commit()

        return Response(
            status_code=status.HTTP_204_NO_CONTENT
        )

    except SQLAlchemyError as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to delete your lesson.",
        ) from error


# 3. Retrieve saved quizzes and attempt summaries.

@router.get(
    "/quizzes",
    response_model=list[SavedQuizSummary],
)
def get_saved_quizzes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    user_id = current_user.id

    try:

        # Rank attempts from newest to oldest
        # and count attempts for each quiz.

        ranked_attempts = (

            select(

                QuizAttempt.quiz_id,

                QuizAttempt.id.label(
                    "latest_attempt_id"
                ),

                QuizAttempt.score_percentage.label(
                    "latest_score"
                ),

                QuizAttempt.submitted_at.label(
                    "latest_attempt_at"
                ),

                func.count(QuizAttempt.id)

                .over(
                    partition_by=QuizAttempt.quiz_id
                )

                .label("attempt_count"),

                func.row_number()

                .over(
                    partition_by=QuizAttempt.quiz_id,

                    order_by=(
                        QuizAttempt.submitted_at.desc(),
                        QuizAttempt.id.desc(),
                    ),
                )

                .label("attempt_rank"),

            )

            .where(
                QuizAttempt.user_id == user_id
            )

            .subquery()

        )

        # Keep only the latest attempt for each quiz.

        latest_attempts = (

            select(ranked_attempts)

            .where(
                ranked_attempts.c.attempt_rank == 1
            )

            .subquery()

        )

        # Retrieve all owned quizzes, including
        # quizzes that have not been attempted.

        quizzes = db.execute(

            select(

                Quiz.id,
                Quiz.lesson_id,
                Quiz.title,
                Quiz.subject,
                Quiz.topic,
                Quiz.difficulty,
                Quiz.question_count,
                Quiz.created_at,

                func.coalesce(
                    latest_attempts.c.attempt_count,
                    0,
                ).label("attempt_count"),

                latest_attempts.c.latest_attempt_id,
                latest_attempts.c.latest_score,
                latest_attempts.c.latest_attempt_at,

            )

            .outerjoin(
                latest_attempts,

                Quiz.id ==
                latest_attempts.c.quiz_id,
            )

            .where(
                Quiz.user_id == user_id
            )

            .order_by(
                Quiz.created_at.desc(),
                Quiz.id.desc(),
            )

        ).mappings().all()

        return [
            SavedQuizSummary(**quiz)
            for quiz in quizzes
        ]

    except SQLAlchemyError as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve your quiz history.",
        ) from error