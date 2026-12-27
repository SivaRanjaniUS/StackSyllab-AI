from datetime import datetime

from sqlalchemy import (
    String, Integer, Boolean,
    ForeignKey, DateTime, func
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import (
    Mapped, mapped_column, relationship
)

from app.core.database import Base


class LearningProfile(Base):
    __tablename__ = "learning_profiles"

    id: Mapped[int] = mapped_column(
        primary_key=True
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True
    )

    skill_level: Mapped[str] = mapped_column(
        String(20),
        default="beginner"
    )

    teaching_preferences: Mapped[list[str]] = mapped_column(
        JSONB,
        default=lambda: ["step_by_step", "real_world_examples"]
    )

    content_depth: Mapped[str] = mapped_column(
        String(20),
        default="balanced"
    )

    learning_goal: Mapped[str] = mapped_column(
        String(50),
        default="strengthen_fundamentals"
    )

    session_duration: Mapped[int] = mapped_column(
        Integer,
        default=30
    )

    personalization_enabled: Mapped[bool] = mapped_column(
        Boolean,
        default=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

    user = relationship(
        "User",
        back_populates="learning_profile"
    )