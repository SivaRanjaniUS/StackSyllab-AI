
from sqlalchemy import text, inspect

from app.core.database import engine
from app.models.password_reset_token import PasswordResetToken


def migrate():
    with engine.begin() as connection:

        users_before = connection.execute(
            text("SELECT COUNT(*) FROM users")
        ).scalar_one()

        print(f"Users before migration: {users_before}")

        connection.execute(
            text("""
                ALTER TABLE users
                ADD COLUMN IF NOT EXISTS
                token_version INTEGER NOT NULL DEFAULT 1
            """)
        )

        PasswordResetToken.__table__.create(
            bind=connection,
            checkfirst=True
        )

        users_after = connection.execute(
            text("SELECT COUNT(*) FROM users")
        ).scalar_one()

        print(f"Users after migration: {users_after}")

        if users_before != users_after:
            raise RuntimeError(
                "User count changed during migration."
            )

        inspector = inspect(connection)

        user_columns = {
            column["name"]
            for column in inspector.get_columns("users")
        }

        if "token_version" not in user_columns:
            raise RuntimeError(
                "token_version column was not created."
            )

        if not inspector.has_table("password_reset_tokens"):
            raise RuntimeError(
                "Password reset token table was not created."
            )

    print("Password reset migration completed successfully.")


if __name__ == "__main__":
    migrate()
