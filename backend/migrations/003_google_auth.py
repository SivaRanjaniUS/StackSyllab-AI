
from sqlalchemy import text, inspect

from app.core.database import engine


def migrate():

    print("Starting Google authentication migration...")

    with engine.begin() as connection:

        users_before = connection.execute(
            text("SELECT COUNT(*) FROM users")
        ).scalar_one()

        print(f"Users before migration: {users_before}")

        # Add Google's unique account identifier
        connection.execute(
            text("""
                ALTER TABLE users
                ADD COLUMN IF NOT EXISTS
                google_sub VARCHAR(255)
            """)
        )

        # Ensure Google identifiers are unique
        connection.execute(
            text("""
                DO $$
                BEGIN
                    IF NOT EXISTS (
                        SELECT 1
                        FROM pg_constraint
                        WHERE conname = 'uq_users_google_sub'
                        AND conrelid = 'users'::regclass
                    ) THEN
                        ALTER TABLE users
                        ADD CONSTRAINT uq_users_google_sub
                        UNIQUE (google_sub);
                    END IF;
                END $$;
            """)
        )

        # Allow Google-only accounts
        connection.execute(
            text("""
                ALTER TABLE users
                ALTER COLUMN password_hash
                DROP NOT NULL
            """)
        )

        # Require at least one authentication method
        connection.execute(
            text("""
                DO $$
                BEGIN
                    IF NOT EXISTS (
                        SELECT 1
                        FROM pg_constraint
                        WHERE conname = 'ck_users_auth_method'
                        AND conrelid = 'users'::regclass
                    ) THEN
                        ALTER TABLE users
                        ADD CONSTRAINT ck_users_auth_method
                        CHECK (
                            password_hash IS NOT NULL
                            OR google_sub IS NOT NULL
                        );
                    END IF;
                END $$;
            """)
        )

        users_after = connection.execute(
            text("SELECT COUNT(*) FROM users")
        ).scalar_one()

        print(f"Users after migration: {users_after}")

        if users_before != users_after:
            raise RuntimeError(
                "User count changed. Migration rolled back."
            )

        inspector = inspect(connection)

        columns = {
            column["name"]: column
            for column in inspector.get_columns("users")
        }

        if "google_sub" not in columns:
            raise RuntimeError(
                "Google identifier column was not created."
            )

        if not columns["password_hash"]["nullable"]:
            raise RuntimeError(
                "Password hash must allow NULL."
            )

        print("google_sub column verified.")
        print("Nullable password_hash verified.")
        print("Existing user count preserved.")

    print("Google authentication migration completed successfully.")


if __name__ == "__main__":
    migrate()
