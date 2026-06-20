from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache
from typing import List
import json


class Settings(BaseSettings):
    # Database
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_DB: str = "parksense"
    POSTGRES_USER: str = "parksense_user"
    POSTGRES_PASSWORD: str = "parksense_secret_2024"
    DATABASE_URL: str = "sqlite+aiosqlite:///./parksense_dev.db"
    DATABASE_SYNC_URL: str = "sqlite:///./parksense_dev.db"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # ML Service
    ML_SERVICE_URL: str = "http://localhost:8001"

    # JWT
    JWT_SECRET_KEY: str = "parksense_jwt_super_secret_key_2024_change_in_production"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # Rate Limiting
    API_RATE_LIMIT: int = 100
    API_RATE_LIMIT_WINDOW: int = 60

    # CORS
    CORS_ORIGINS: str = '["http://localhost:3000","http://localhost:5173"]'

    # App
    ENVIRONMENT: str = "development"
    LOG_LEVEL: str = "INFO"

    # CIS Weights
    CIS_W1: float = 0.30
    CIS_W2: float = 0.25
    CIS_W3: float = 0.25
    CIS_W4: float = 0.20

    # Ports
    API_PORT: int = 8000
    ML_PORT: int = 8001
    FRONTEND_PORT: int = 3000

    model_config = SettingsConfigDict(
        # Try .env.local first (local dev override), then .env
        env_file=(".env.local", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    def get_cors_origins(self) -> List[str]:
        try:
            return json.loads(self.CORS_ORIGINS)
        except Exception:
            return ["http://localhost:3000", "http://localhost:5173"]


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
