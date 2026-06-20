"""
Redis client — gracefully degrades when Redis is unavailable (local dev without Docker).
"""
import redis.asyncio as aioredis
from loguru import logger
from app.core.config import get_settings

settings = get_settings()

_redis_pool: aioredis.Redis | None = None
_redis_available: bool = True


async def get_redis() -> aioredis.Redis | None:
    """
    Return a shared async Redis connection (lazily initialised).
    Returns None if Redis is not reachable — callers must handle the None case.
    """
    global _redis_pool, _redis_available

    if not _redis_available:
        return None

    if _redis_pool is None:
        try:
            _redis_pool = aioredis.from_url(
                settings.REDIS_URL,
                encoding="utf-8",
                decode_responses=True,
                max_connections=20,
                socket_connect_timeout=2,
                socket_timeout=2,
            )
            await _redis_pool.ping()
            logger.info("Redis connection established")
        except Exception as e:
            logger.warning(f"Redis unavailable ({e}) — running without cache")
            _redis_available = False
            _redis_pool = None
            return None

    return _redis_pool


async def close_redis() -> None:
    global _redis_pool, _redis_available
    if _redis_pool:
        await _redis_pool.aclose()
        _redis_pool = None
    _redis_available = True  # reset so reconnect is attempted on next start
