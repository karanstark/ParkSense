from fastapi import FastAPI, Request, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from loguru import logger
from starlette.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from app.core.config import get_settings, Settings
from app.core.database import create_tables, async_engine
from app.core.redis_client import get_redis
from app.routers import auth, violations, hotspots, enforcement, trends, predict, detect, websocket

settings: Settings = get_settings()

limiter = Limiter(key_func=get_remote_address, default_limits=[f"{settings.API_RATE_LIMIT}/{settings.API_RATE_LIMIT_WINDOW}s"])

app = FastAPI(
    title="ParkSense AI Backend",
    version="1.0.0",
    description="FastAPI backend for ParkSense AI – parking violation detection, scoring, and analytics.",
    openapi_url="/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(429, _rate_limit_exceeded_handler)

# Logger middleware
class LogMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        logger.info(f"{request.method} {request.url.path}")
        response = await call_next(request)
        logger.info(f"Response status: {response.status_code}")
        return response

app.add_middleware(LogMiddleware)

# Register routers
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(violations.router, prefix="/api/violations", tags=["violations"])
app.include_router(hotspots.router, prefix="/api/hotspots", tags=["hotspots"])
app.include_router(enforcement.router, prefix="/api/enforcement", tags=["enforcement"])
app.include_router(trends.router, prefix="/api/trends", tags=["trends"])
app.include_router(predict.router, prefix="/api/predict", tags=["predict"])
app.include_router(detect.router, prefix="/api/detect", tags=["detect"])
app.include_router(websocket.router, tags=["websocket"])

# Health check endpoint
@app.get("/health", summary="Health check", tags=["health"])
async def health():
    from sqlalchemy import text
    db_status = "ready"
    redis_status = "ready"

    try:
        async with async_engine.begin() as conn:
            await conn.execute(text("SELECT 1"))
    except Exception as e:
        db_status = f"error: {e}"

    try:
        redis = await get_redis()
        if redis:
            await redis.ping()
        else:
            redis_status = "unavailable (degraded mode)"
    except Exception as e:
        redis_status = f"error: {e}"

    if db_status != "ready":
        raise HTTPException(status_code=503, detail=f"Database unavailable: {db_status}")

    return {"status": "ok", "database": db_status, "redis": redis_status}

# Startup / shutdown events
@app.on_event("startup")
async def on_startup():
    logger.info("Starting up – creating tables if missing")
    await create_tables()
    # Initialize Redis connection pool lazily via get_redis when needed

@app.on_event("shutdown")
async def on_shutdown():
    logger.info("Shutting down – closing DB engine")
    await async_engine.dispose()
