import os

from dotenv import load_dotenv
from google import genai
from groq import Groq

load_dotenv()


# Check Gemini models

print("\n--- GEMINI MODELS ---")

try:
    gemini_client = genai.Client(
        api_key=os.getenv("GEMINI_API_KEY")
    )

    for model in gemini_client.models.list():
        actions = model.supported_actions or []

        if "generateContent" in actions:
            print(model.name)

except Exception as error:
    print("Gemini check failed:", type(error).__name__)


# Check Groq models

print("\n--- GROQ MODELS ---")

try:
    groq_client = Groq(
        api_key=os.getenv("GROQ_API_KEY")
    )

    models = groq_client.models.list()

    for model in models.data:
        if model.active:
            print(model.id)

except Exception as error:
    print("Groq check failed:", type(error).__name__)