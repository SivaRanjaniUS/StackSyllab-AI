
from sqlalchemy import text, inspect

from app.core.database import engine
from app.models.email_verification_token import (
    EmailVerificationToken,
)


def migrate():

    print("Starting email verification migration...")

    with engine.begin() as connection:

        users_before = connection.execute(
            text("SELECT COUNT(*) FROM users")
        ).scalar_one()

        connection.execute(
            text("""
                ALTER TABLE users
                ADD COLUMN IF NOT EXISTS
                is_email_verified BOOLEAN
                NOT NULL DEFAULT FALSE
            """)
        )

        print("User verification column ready.")

        EmailVerificationToken.__table__.create(
            bind=connection,
            checkfirst=True
        )

        print("Verification token table ready.")

        users_after = connection.execute(
            text("SELECT COUNT(*) FROM users")
        ).scalar_one()

        if users_before != users_after:
            raise RuntimeError(
                "User count changed during migration."
            )

        columns = {
            column["name"]
            for column in inspect(connection).get_columns(
                "users"
            )
        }

        if "is_email_verified" not in columns:
            raise RuntimeError(
                "Verification column is missing."
            )

        print(f"Users before migration: {users_before}")
        print(f"Users after migration: {users_after}")

    print("Migration completed successfully.")


if __name__ == "__main__":
    migrate()
