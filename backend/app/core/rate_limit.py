import time
from collections import defaultdict, deque
from threading import Lock

from fastapi import Request

from app.core.errors import TooManyRequests


class SlidingWindowLimiter:
    """In-memory limiter (per process). Swap for Redis when running several instances."""

    def __init__(self, max_calls: int, window_seconds: int = 60):
        self.max_calls = max_calls
        self.window = window_seconds
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()

    def __call__(self, request: Request) -> None:
        key = request.client.host if request.client else "unknown"
        now = time.monotonic()
        with self._lock:
            hits = self._hits[key]
            while hits and now - hits[0] > self.window:
                hits.popleft()
            if len(hits) >= self.max_calls:
                raise TooManyRequests("Too many requests, please slow down")
            hits.append(now)
