from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Response,
    status,
)

from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.core.database import get_db
from app.core.dependencies import get_current_user

from app.models.quiz import Quiz
from app.models.quiz_attempt import QuizAttempt
from app.models.user import User

from app.schemas.quiz_attempt import (
    QuizAttemptRequest,
    QuizAttemptResponse,
)

from app.services.quiz_attempt_service import (
    evaluate_quiz,
    build_attempt_response,
    QuizEvaluationError,
)

from app.services.concept_performance_service import (
    update_concept_performance,
)


router = APIRouter(
    prefix="/api/quizzes",
    tags=["Quiz Attempts"],
)


# Retrieve a quiz belonging to the current user

def get_owned_quiz(db, quiz_id, user_id):

    quiz = db.scalar(
        select(Quiz).where(
            Quiz.id == quiz_id,
            Quiz.user_id == user_id,
        )
    )

    if quiz is None:

        raise HTTPException(
            status_code=404,
            detail="Quiz not found.",
        )

    return quiz


# Find an existing submission

def find_submission(db, user_id, submission_id):

    return db.scalar(
        select(QuizAttempt).where(
            QuizAttempt.user_id == user_id,
            QuizAttempt.submission_id == submission_id,
        )
    )


# Ensure a repeated submission matches the original request

def verify_repeated_submission(
    attempt,
    quiz_id,
    data,
):

    original_answers = {
        answer["question_id"]:
            answer["selected_option_index"]
        for answer in attempt.submitted_answers
    }

    incoming_answers = {
        answer.question_id:
            answer.selected_option_index
        for answer in data.answers
    }

    if (
        attempt.quiz_id != quiz_id
        or original_answers != incoming_answers
        or attempt.duration_seconds != data.duration_seconds
    ):

        raise HTTPException(
            status_code=409,
            detail=(
                "This submission ID has already been "
                "used for a different attempt."
            ),
        )


# Submit and evaluate quiz

@router.post(
    "/{quiz_id}/attempts",
    response_model=QuizAttemptResponse,
    status_code=status.HTTP_201_CREATED,
    responses={
        200: {
            "description": "Existing submission returned."
        }
    },
)
def submit_quiz_attempt(
    quiz_id: int,
    data: QuizAttemptRequest,
    response: Response,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    user_id = current_user.id

    submission_id = str(data.submission_id)

    try:

        quiz = get_owned_quiz(
            db,
            quiz_id,
            user_id,
        )

        existing_attempt = find_submission(
            db,
            user_id,
            submission_id,
        )

        # Return existing result for repeated requests

        if existing_attempt is not None:

            verify_repeated_submission(
                existing_attempt,
                quiz_id,
                data,
            )

            response.status_code = status.HTTP_200_OK

            return build_attempt_response(
                quiz,
                existing_attempt,
            )

        # Calculate score on the server

        evaluation = evaluate_quiz(
            quiz.questions,
            data.answers,
        )

        attempt = QuizAttempt(
            quiz_id=quiz.id,
            user_id=user_id,
            submission_id=submission_id,
            submitted_answers=[
                answer.model_dump(mode="json")
                for answer in data.answers
            ],
            correct_count=evaluation["correct_count"],
            total_questions=evaluation["total_questions"],
            score_percentage=evaluation["score_percentage"],
            duration_seconds=data.duration_seconds,
        )

        db.add(attempt)

        db.flush()
        db.refresh(attempt)

        # Update the learner's concept performance
        # Session 16 - Adaptive learning

        update_concept_performance(
            db=db,
            user_id=user_id,
            subject=quiz.subject,
            questions=quiz.questions,
            submitted_answers={
                answer.question_id:
                    answer.selected_option_index
                for answer in data.answers
            },
        )

        # Build the evaluated quiz result

        result = build_attempt_response(
            quiz,
            attempt,
        )

        # Save both the attempt and concept performance
        # within the same database transaction

        db.commit()

        return result

    except QuizEvaluationError as error:

        db.rollback()

        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    except IntegrityError as error:

        db.rollback()

        # Handle simultaneous duplicate submissions

        try:

            existing_attempt = find_submission(
                db,
                user_id,
                submission_id,
            )

            if existing_attempt is not None:

                verify_repeated_submission(
                    existing_attempt,
                    quiz_id,
                    data,
                )

                quiz = get_owned_quiz(
                    db,
                    quiz_id,
                    user_id,
                )

                response.status_code = status.HTTP_200_OK

                return build_attempt_response(
                    quiz,
                    existing_attempt,
                )

        except SQLAlchemyError as lookup_error:

            db.rollback()

            raise HTTPException(
                status_code=500,
                detail="Unable to retrieve your quiz result.",
            ) from lookup_error

        raise HTTPException(
            status_code=409,
            detail=(
                "Unable to save this attempt. "
                "Please try again."
            ),
        ) from error

    except SQLAlchemyError as error:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to save your quiz attempt.",
        ) from error


# Retrieve a previously saved attempt

@router.get(
    "/attempts/{attempt_id}",
    response_model=QuizAttemptResponse,
)
def get_quiz_attempt(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    attempt = db.scalar(
        select(QuizAttempt).where(
            QuizAttempt.id == attempt_id,
            QuizAttempt.user_id == current_user.id,
        )
    )

    if attempt is None:

        raise HTTPException(
            status_code=404,
            detail="Quiz attempt not found.",
        )

    quiz = get_owned_quiz(
        db,
        attempt.quiz_id,
        current_user.id,
    )

    return build_attempt_response(
        quiz,
        attempt,
    )


# Retrieve attempt history for a particular quiz

@router.get(
    "/{quiz_id}/attempts",
    response_model=list[QuizAttemptResponse],
)
def get_quiz_attempt_history(
    quiz_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    quiz = get_owned_quiz(
        db,
        quiz_id,
        current_user.id,
    )

    attempts = db.scalars(
        select(QuizAttempt)
        .where(
            QuizAttempt.quiz_id == quiz_id,
            QuizAttempt.user_id == current_user.id,
        )
        .order_by(
            QuizAttempt.submitted_at.desc(),
            QuizAttempt.id.desc(),
        )
    ).all()

    return [
        build_attempt_response(
            quiz,
            attempt,
        )
        for attempt in attempts
    ]