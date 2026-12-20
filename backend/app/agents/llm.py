import logging
import time

from google import genai
from google.genai import types

from app.core.config import settings
from app.core.errors import UpstreamError

log = logging.getLogger(__name__)
_client: genai.Client | None = None


def _get_client() -> genai.Client:
    global _client
    if _client is None:
        if not settings.GEMINI_API_KEY:
            raise UpstreamError("AI service is not configured")
        _client = genai.Client(api_key=settings.GEMINI_API_KEY)
    return _client


def generate(
    contents,
    system_instruction: str | None = None,
    tools: list | None = None,
    temperature: float = 0.3,
    retries: int = 3,
) -> str:
    """Calls Gemini. Python callables in `tools` are executed automatically (function calling)."""
    config = types.GenerateContentConfig(
        system_instruction=system_instruction,
        temperature=temperature,
        max_output_tokens=4096,
        tools=tools or None,
        automatic_function_calling=(
            types.AutomaticFunctionCallingConfig(maximum_remote_calls=6) if tools else None
        ),
    )
    last_exc: Exception | None = None
    for attempt in range(retries):
        try:
            response = _get_client().models.generate_content(
                model=settings.GEMINI_MODEL, contents=contents, config=config
            )
            if response.text:
                return response.text.strip()
            raise RuntimeError("Gemini returned an empty response")
        except UpstreamError:
            raise
        except Exception as exc:  # network, quota, empty text...
            last_exc = exc
            log.warning("Gemini call failed (attempt %s/%s): %s", attempt + 1, retries, exc)
            time.sleep(0.6 * (2 ** attempt))
    raise UpstreamError("The AI assistant is temporarily unavailable. Please try again.") from last_exc
