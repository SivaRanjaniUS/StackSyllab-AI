import os
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

GEMINI_MODEL = os.getenv(
    "GEMINI_MODEL", "gemini-3.1-flash-lite"
)

GROQ_MODEL = os.getenv(
    "GROQ_MODEL", "openai/gpt-oss-20b"
)

AI_PRIMARY_PROVIDER = os.getenv(
    "AI_PRIMARY_PROVIDER", "gemini"
)

AI_FALLBACK_PROVIDER = os.getenv(
    "AI_FALLBACK_PROVIDER", "groq"
)

AI_TIMEOUT_SECONDS = float(
    os.getenv("AI_TIMEOUT_SECONDS", "45")
)