from app.core.config import settings
from app.core.rate_limit import SlidingWindowLimiter

auth_limiter = SlidingWindowLimiter(settings.RATE_LIMIT_AUTH_PER_MINUTE)
chat_limiter = SlidingWindowLimiter(settings.RATE_LIMIT_CHAT_PER_MINUTE)
