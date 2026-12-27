from sqlalchemy import (
    String, Boolean, DateTime, func
)
from sqlalchemy.orm import (
    Mapped, mapped_column, relationship
)
from datetime import datetime

from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(
        primary_key=True
    )

    name: Mapped[str] = mapped_column(
        String(100)
    )

    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        index=True
    )

    password_hash: Mapped[str] = mapped_column(
        String(255)
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    learning_profile = relationship(
        "LearningProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan"
    )