from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.models.concept_performance import ConceptPerformance
from app.models.quiz import Quiz
from app.models.quiz_attempt import QuizAttempt


MIN_CONCEPT_ANSWERS = 5

MIN_DISTINCT_QUIZZES = 3

DIFFICULTY_LEVELS = [
    "beginner",
    "intermediate",
    "advanced",
]


def calculate_accuracy(
    correct_answers: int,
    total_answered: int,
) -> float:

    if total_answered <= 0:
        return 0.0

    return round(
        correct_answers / total_answered * 100,
        2,
    )


def classify_performance(
    correct_answers: int,
    total_answered: int,
) -> str:

    if total_answered < MIN_CONCEPT_ANSWERS:
        return "insufficient_data"

    accuracy = correct_answers / total_answered * 100

    if accuracy < 50:
        return "revisit"

    if accuracy < 80:
        return "reinforce"

    return "challenge"


def get_concept_performance(
    db: Session,
    user_id: int,
    subject: str | None = None,
) -> list[dict]:

    statement = select(ConceptPerformance).where(
        ConceptPerformance.user_id == user_id
    )

    if subject is not None:

        statement = statement.where(
            ConceptPerformance.subject == subject
        )

    records = db.scalars(
        statement.order_by(
            ConceptPerformance.last_practiced_at.desc()
        )
    ).all()

    return [

        {
            "subject": record.subject,

            "concept": record.concept,

            "total_answered": record.total_answered,

            "correct_answers": record.correct_answers,

            "accuracy": calculate_accuracy(
                record.correct_answers,
                record.total_answered,
            ),

            "recommendation": classify_performance(
                record.correct_answers,
                record.total_answered,
            ),

            "last_practiced_at":
                record.last_practiced_at,
        }

        for record in records

    ]


def get_learning_recommendations(
    db: Session,
    user_id: int,
    subject: str | None = None,
    limit: int = 5,
) -> list[dict]:

    performance = get_concept_performance(
        db=db,
        user_id=user_id,
        subject=subject,
    )

    priorities = {
        "revisit": 0,
        "reinforce": 1,
        "challenge": 2,
    }

    recommendations = [

        item

        for item in performance

        if item["recommendation"] != "insufficient_data"

    ]

    recommendations.sort(
        key=lambda item: (
            priorities[item["recommendation"]],
            item["accuracy"],
            -item["total_answered"],
        )
    )

    return recommendations[:limit]


def recommend_difficulty(
    current_difficulty: str,
    average_score: float,
    distinct_quiz_count: int,
) -> str:

    if current_difficulty not in DIFFICULTY_LEVELS:

        raise ValueError("Invalid difficulty level.")

    if distinct_quiz_count < MIN_DISTINCT_QUIZZES:

        return current_difficulty

    current_index = DIFFICULTY_LEVELS.index(
        current_difficulty
    )

    if average_score >= 80:

        new_index = min(
            current_index + 1,
            len(DIFFICULTY_LEVELS) - 1,
        )

    elif average_score < 50:

        new_index = max(
            current_index - 1,
            0,
        )

    else:

        new_index = current_index

    return DIFFICULTY_LEVELS[new_index]


def get_adaptive_difficulty(
    db: Session,
    user_id: int,
    subject: str,
    topic: str,
    current_difficulty: str,
) -> str:

    # Rank attempts to identify the first attempt
    # for each quiz.

    ranked_attempts = (

        select(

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

            QuizAttempt.user_id == user_id,

            Quiz.user_id == user_id,

            Quiz.subject == subject,

            func.lower(func.trim(Quiz.topic))
                == topic.strip().lower(),

            Quiz.difficulty == current_difficulty,

        )

        .subquery()

    )

    # Use the five most recent distinct quizzes.

    scores = db.scalars(

        select(ranked_attempts.c.score_percentage)

        .where(
            ranked_attempts.c.attempt_rank == 1
        )

        .order_by(
            ranked_attempts.c.submitted_at.desc()
        )

        .limit(5)

    ).all()

    if len(scores) < MIN_DISTINCT_QUIZZES:

        return current_difficulty

    average_score = sum(
        float(score) for score in scores
    ) / len(scores)

    return recommend_difficulty(

        current_difficulty=current_difficulty,

        average_score=average_score,

        distinct_quiz_count=len(scores),

    )