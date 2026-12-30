from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    func,
)

from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class ConceptPerformance(Base):

    __tablename__ = "concept_performance"

    __table_args__ = (

        UniqueConstraint(
            "user_id",
            "subject",
            "concept",
            name="uq_user_subject_concept",
        ),

        CheckConstraint(
            "total_answered >= 0",
            name="ck_concept_total_answered",
        ),

        CheckConstraint(
            "correct_answers >= 0 "
            "AND correct_answers <= total_answered",
            name="ck_concept_correct_answers",
        ),

    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True,
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    subject: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    concept: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    total_answered: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default="0",
    )

    correct_answers: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=0,
        server_default="0",
    )

    last_practiced_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )