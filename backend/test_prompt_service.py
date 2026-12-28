from app.schemas.learning import LearningRequest
from app.schemas.profile import ProfileRequest

from app.services.prompt_service import (
    build_learning_prompt,
)


profile = ProfileRequest(
    skill_level="beginner",

    teaching_preferences=[
        "code_first",
        "storytelling",
        "step_by_step",
    ],

    content_depth="balanced",

    learning_goal="strengthen_fundamentals",

    session_duration=30,

    personalization_enabled=True,
)


request = LearningRequest(
    subject="Python",
    topic="Decorators",
    content_type="explanation",
)


result = build_learning_prompt(
    request,
    profile
)


print("\n--- STACKSYLLAB AI ---")

print("Skill level:", result["skill_level"])

print("Personalized:", result["personalized"])

print("\n--- SYSTEM PROMPT ---\n")

print(result["system_prompt"])

print("\n--- GENERATED PROMPT ---\n")

print(result["prompt"])