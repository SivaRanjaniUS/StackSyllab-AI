from app.services.ai_service import (
    generate_ai_content,
    AIServiceError,
)

try:

    result = generate_ai_content(
        prompt=(
            "Explain Python lists in three short "
            "sentences with one simple code example."
        ),
        system_prompt=(
            "You are a beginner-friendly Python instructor. "
            "Keep your answer concise."
        ),
    )

    print("\n--- STACKSYLLAB AI ---")

    print("Provider:", result["provider"])
    print("Model:", result["model"])
    print("Fallback used:", result["fallback_used"])

    print("\nGenerated content:\n")
    print(result["content"])

except AIServiceError as error:

    print("AI generation failed:", str(error))