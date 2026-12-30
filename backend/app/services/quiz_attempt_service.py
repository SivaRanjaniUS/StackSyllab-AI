from app.schemas.quiz_attempt import (
    SubmittedAnswer,
    QuestionResult,
    QuizAttemptResponse,
)


class QuizEvaluationError(Exception):
    pass


def evaluate_quiz(
    questions: list[dict],
    answers: list[SubmittedAnswer],
):

    question_ids = {
        question["id"]
        for question in questions
    }

    submitted_answers = {
        answer.question_id: answer.selected_option_index
        for answer in answers
    }

    if len(answers) != len(submitted_answers):

        raise QuizEvaluationError(
            "Duplicate question IDs are not allowed."
        )

    if question_ids != set(submitted_answers):

        raise QuizEvaluationError(
            "Submit exactly one answer for every question in this quiz."
        )

    if not questions:

        raise QuizEvaluationError(
            "This quiz does not contain any questions."
        )

    results = []
    correct_count = 0

    for question in questions:

        selected_index = submitted_answers[
            question["id"]
        ]

        correct_index = question[
            "correct_option_index"
        ]

        is_correct = selected_index == correct_index

        if is_correct:
            correct_count += 1

        results.append(
            QuestionResult(
                question_id=question["id"],
                question=question["question"],
                options=question["options"],
                selected_option_index=selected_index,
                correct_option_index=correct_index,
                is_correct=is_correct,
                explanation=question["explanation"],
                concept=question["concept"],
                question_type=question["question_type"],
            )
        )

    total_questions = len(questions)

    score_percentage = round(
        (correct_count / total_questions) * 100,
        2,
    )

    return {
        "correct_count": correct_count,
        "incorrect_count": total_questions - correct_count,
        "total_questions": total_questions,
        "score_percentage": score_percentage,
        "results": results,
    }


def build_attempt_response(quiz, attempt):

    answers = [
        SubmittedAnswer.model_validate(answer)
        for answer in attempt.submitted_answers
    ]

    evaluation = evaluate_quiz(
        quiz.questions,
        answers,
    )

    return QuizAttemptResponse(
        id=attempt.id,
        quiz_id=quiz.id,
        submission_id=attempt.submission_id,
        title=quiz.title,
        subject=quiz.subject,
        topic=quiz.topic,
        difficulty=quiz.difficulty,
        correct_count=attempt.correct_count,
        incorrect_count=(
            attempt.total_questions -
            attempt.correct_count
        ),
        total_questions=attempt.total_questions,
        score_percentage=attempt.score_percentage,
        duration_seconds=attempt.duration_seconds,
        submitted_at=attempt.submitted_at,
        results=evaluation["results"],
    )