from sqlalchemy import (
    Integer,
    Float,
    ForeignKey,
    DateTime,
    CheckConstraint,
    UniqueConstraint,
    String,
    func,
)

from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class QuizAttempt(Base):

    __tablename__ = "quiz_attempts"

    __table_args__ = (

        CheckConstraint(
            "total_questions IN (5, 10, 15)",
            name="ck_attempt_question_count",
        ),

        CheckConstraint(
            "correct_count >= 0 AND correct_count <= total_questions",
            name="ck_attempt_correct_count",
        ),

        CheckConstraint(
            "score_percentage >= 0 AND score_percentage <= 100",
            name="ck_attempt_score",
        ),

        CheckConstraint(
            "duration_seconds >= 0",
            name="ck_attempt_duration",
        ),

        UniqueConstraint(
            "user_id",
            "submission_id",
            name="uq_attempt_user_submission",
        ),

    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    quiz_id: Mapped[int] = mapped_column(
        ForeignKey("quizzes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    submission_id: Mapped[str] = mapped_column(
        String(36),
        nullable=False,
    )

    submitted_answers: Mapped[list[dict]] = mapped_column(
        JSONB,
        nullable=False,
    )

    correct_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    total_questions: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    score_percentage: Mapped[float] = mapped_column(
        Float,
        nullable=False,
    )

    duration_seconds: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    submitted_at = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )