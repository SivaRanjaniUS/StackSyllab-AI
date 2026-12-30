from collections import defaultdict

from sqlalchemy import func
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.models.concept_performance import ConceptPerformance


def normalize_concept(concept: str) -> str:

    return " ".join(concept.split()).casefold()


def aggregate_concept_performance(
    questions: list[dict],
    submitted_answers: dict[int, int],
) -> dict:

    performance = defaultdict(
        lambda: {
            "total_answered": 0,
            "correct_answers": 0,
        }
    )

    for question in questions:

        question_id = question["id"]

        if question_id not in submitted_answers:
            continue

        concept = normalize_concept(
            question["concept"]
        )

        if not concept:
            raise ValueError(
                "Question concept cannot be empty."
            )

        selected_option = submitted_answers[question_id]

        correct_option = question["correct_option_index"]

        performance[concept]["total_answered"] += 1

        if selected_option == correct_option:

            performance[concept]["correct_answers"] += 1

    return dict(performance)


def update_concept_performance(
    db: Session,
    user_id: int,
    subject: str,
    questions: list[dict],
    submitted_answers: dict[int, int],
) -> None:

    performance = aggregate_concept_performance(
        questions=questions,
        submitted_answers=submitted_answers,
    )

    for concept, counts in sorted(performance.items()):

        statement = insert(ConceptPerformance).values(

            user_id=user_id,

            subject=subject,

            concept=concept,

            total_answered=counts["total_answered"],

            correct_answers=counts["correct_answers"],

            last_practiced_at=func.now(),

        )

        statement = statement.on_conflict_do_update(

            constraint="uq_user_subject_concept",

            set_={

                "total_answered":
                    ConceptPerformance.total_answered
                    + statement.excluded.total_answered,

                "correct_answers":
                    ConceptPerformance.correct_answers
                    + statement.excluded.correct_answers,

                "last_practiced_at": func.now(),

            },

        )

        db.execute(statement)