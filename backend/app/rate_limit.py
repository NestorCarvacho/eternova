import time
from collections import defaultdict
from threading import Lock

from fastapi import HTTPException

_hits: dict[str, list[float]] = defaultdict(list)
_lock = Lock()


def _allow(key: str, *, max_hits: int, window_seconds: float) -> bool:
    now = time.time()
    with _lock:
        bucket = _hits[key]
        bucket[:] = [stamp for stamp in bucket if now - stamp < window_seconds]
        if len(bucket) >= max_hits:
            return False
        bucket.append(now)
    return True


def allow_contact(ip: str) -> bool:
    return _allow(ip, max_hits=30, window_seconds=60.0)


def check_rate_limit(key: str, *, limit: int, window_seconds: float = 60.0) -> None:
    if not _allow(key, max_hits=limit, window_seconds=window_seconds):
        raise HTTPException(status_code=429, detail="rate_limited")