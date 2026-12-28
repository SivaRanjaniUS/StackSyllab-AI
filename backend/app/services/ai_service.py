import logging

import httpx

from google import genai
from google.genai import types
from google.genai.errors import APIError

from groq import Groq, APIConnectionError, APIStatusError

from app.core.ai_config import (
    GEMINI_API_KEY,
    GROQ_API_KEY,
    GEMINI_MODEL,
    GROQ_MODEL,
    AI_PRIMARY_PROVIDER,
    AI_FALLBACK_PROVIDER,
    AI_TIMEOUT_SECONDS,
)

logger = logging.getLogger(__name__)


class AIServiceError(Exception):
    pass


class EmptyAIResponseError(Exception):
    pass


class ProviderUnavailableError(Exception):
    pass


# Gemini provider

def generate_with_gemini(prompt, system_prompt):

    if not GEMINI_API_KEY:
        raise ProviderUnavailableError(
            "Gemini is not configured"
        )

    with genai.Client(
        api_key=GEMINI_API_KEY,
        http_options=types.HttpOptions(
            timeout=int(AI_TIMEOUT_SECONDS * 1000),
            retry_options=types.HttpRetryOptions(
                attempts=1
            ),
        ),
    ) as client:

        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.4,
                max_output_tokens=4096,
            ),
        )

        content = response.text

    if not content or not content.strip():
        raise EmptyAIResponseError(
            "Gemini returned empty content"
        )

    return {
        "content": content,
        "provider": "gemini",
        "model": GEMINI_MODEL,
    }


# Groq provider

def generate_with_groq(prompt, system_prompt):

    if not GROQ_API_KEY:
        raise ProviderUnavailableError(
            "Groq is not configured"
        )

    with Groq(
        api_key=GROQ_API_KEY,
        timeout=AI_TIMEOUT_SECONDS,
        max_retries=0,
    ) as client:

        response = client.chat.completions.create(
            model=GROQ_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": system_prompt,
                },
                {
                    "role": "user",
                    "content": prompt,
                },
            ],
            temperature=0.4,
            max_completion_tokens=4096,
        )

        content = response.choices[0].message.content

    if not content or not content.strip():
        raise EmptyAIResponseError(
            "Groq returned empty content"
        )

    return {
        "content": content,
        "provider": "groq",
        "model": GROQ_MODEL,
    }


# Determine whether fallback is appropriate

def can_fallback(error):

    if isinstance(
        error,
        (
            APIConnectionError,
            httpx.TransportError,
            TimeoutError,
            EmptyAIResponseError,
            ProviderUnavailableError,
        ),
    ):
        return True

    if isinstance(error, APIError):
        status = error.code

    elif isinstance(error, APIStatusError):
        status = error.status_code

    else:
        return False

    return (
        status in (404, 408, 429)
        or (
            isinstance(status, int)
            and 500 <= status < 600
        )
    )


# Centralized generation with automatic fallback

def generate_ai_content(
    prompt,
    system_prompt="You are a helpful educational assistant.",
):

    providers = {
        "gemini": generate_with_gemini,
        "groq": generate_with_groq,
    }

    provider_order = list(dict.fromkeys([
        AI_PRIMARY_PROVIDER,
        AI_FALLBACK_PROVIDER,
    ]))

    for index, provider in enumerate(provider_order):

        generate = providers.get(provider)

        if generate is None:
            raise AIServiceError(
                "Invalid AI provider configuration"
            )

        try:
            result = generate(prompt, system_prompt)

            result["fallback_used"] = index > 0

            logger.info(
                "AI generation successful: %s",
                provider,
            )

            return result

        except Exception as error:

            logger.warning(
    "AI provider %s failed: %s | Status: %s",
    provider,
    type(error).__name__,
    getattr(
        error,
        "status_code",
        getattr(error, "code", None)
    ),
)

            if not can_fallback(error):
                raise AIServiceError(
                    "Unable to process the AI request."
                ) from error

    raise AIServiceError(
        "AI services are temporarily unavailable. "
        "Please try again later."
    )