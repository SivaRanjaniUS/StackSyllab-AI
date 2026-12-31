from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.models.lesson import Lesson
from app.models.quiz import Quiz
from app.models.quiz_attempt import QuizAttempt

from app.services.adaptive_learning_service import (
    get_learning_recommendations,
)


RECENT_QUIZ_LIMIT = 5

RECOMMENDATION_LIMIT = 3


# Select the first attempt of every owned quiz.

def get_first_attempts_subquery(user_id: int):

    ranked_attempts = (
        select(
            Quiz.id.label("quiz_id"),
            QuizAttempt.id.label("attempt_id"),
            Quiz.title.label("title"),
            Quiz.subject.label("subject"),
            Quiz.topic.label("topic"),
            Quiz.difficulty.label("difficulty"),
            QuizAttempt.score_percentage.label(
                "score_percentage"
            ),
            QuizAttempt.submitted_at.label(
                "submitted_at"
            ),
            func.row_number().over(
                partition_by=QuizAttempt.quiz_id,
                order_by=(
                    QuizAttempt.submitted_at.asc(),
                    QuizAttempt.id.asc(),
                ),
            ).label("attempt_rank"),
        )
        .join(
            Quiz,
            Quiz.id == QuizAttempt.quiz_id,
        )
        .where(
            Quiz.user_id == user_id,
            QuizAttempt.user_id == user_id,
        )
        .subquery()
    )

    return (
        select(ranked_attempts)
        .where(
            ranked_attempts.c.attempt_rank == 1
        )
        .subquery()
    )


# Retrieve the four dashboard statistics.

def get_dashboard_stats(
    db: Session,
    user_id: int,
    first_attempts,
) -> dict:

    lessons_generated = db.scalar(
        select(func.count(Lesson.id))
        .where(Lesson.user_id == user_id)
    )

    quiz_statistics = db.execute(
        select(
            func.count(
                first_attempts.c.quiz_id
            ).label("quizzes_completed"),

            func.avg(
                first_attempts.c.score_percentage
            ).label("average_score"),
        )
    ).one()

    distinct_topics = (
        select(
            first_attempts.c.subject,
            func.lower(
                func.trim(first_attempts.c.topic)
            ).label("normalized_topic"),
        )
        .distinct()
        .subquery()
    )

    topics_practiced = db.scalar(
        select(func.count())
        .select_from(distinct_topics)
    )

    average_score = (
        round(
            float(quiz_statistics.average_score),
            2,
        )
        if quiz_statistics.average_score is not None
        else None
    )

    return {
        "lessons_generated": lessons_generated,
        "quizzes_completed":
            quiz_statistics.quizzes_completed,
        "average_score": average_score,
        "topics_practiced": topics_practiced,
    }


# Retrieve the most recently generated lesson.

def get_recent_lesson(
    db: Session,
    user_id: int,
) -> dict | None:

    lesson = db.execute(
        select(
            Lesson.id,
            Lesson.title,
            Lesson.subject,
            Lesson.topic,
            Lesson.content_type,
            Lesson.skill_level,
            Lesson.created_at,
        )
        .where(
            Lesson.user_id == user_id
        )
        .order_by(
            Lesson.created_at.desc(),
            Lesson.id.desc(),
        )
        .limit(1)
    ).mappings().first()

    if lesson is None:

        return None

    return dict(lesson)


# Retrieve recent first-attempt quiz scores.

def get_recent_quizzes(
    db: Session,
    first_attempts,
) -> list[dict]:

    records = db.execute(
        select(
            first_attempts.c.quiz_id,
            first_attempts.c.attempt_id,
            first_attempts.c.title,
            first_attempts.c.subject,
            first_attempts.c.topic,
            first_attempts.c.difficulty,
            first_attempts.c.score_percentage,
            first_attempts.c.submitted_at,
        )
        .order_by(
            first_attempts.c.submitted_at.desc(),
            first_attempts.c.attempt_id.desc(),
        )
        .limit(RECENT_QUIZ_LIMIT)
    ).mappings().all()

    # Display oldest to newest in the chart.

    return [
        dict(record)
        for record in reversed(records)
    ]


# Assemble the complete dashboard response.

def get_dashboard_summary(
    db: Session,
    user_id: int,
    personalization_enabled: bool,
) -> dict:

    first_attempts = get_first_attempts_subquery(
        user_id
    )

    stats = get_dashboard_stats(
        db=db,
        user_id=user_id,
        first_attempts=first_attempts,
    )

    recent_lesson = get_recent_lesson(
        db=db,
        user_id=user_id,
    )

    recent_quizzes = get_recent_quizzes(
        db=db,
        first_attempts=first_attempts,
    )

    recommendations = []

    if personalization_enabled:

        recommendations = get_learning_recommendations(
            db=db,
            user_id=user_id,
            limit=RECOMMENDATION_LIMIT,
        )

    return {
        "stats": stats,
        "recent_lesson": recent_lesson,
        "recent_quizzes": recent_quizzes,
        "personalization_enabled":
            personalization_enabled,
        "recommendations": recommendations,
    }