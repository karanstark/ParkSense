from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class MLSettings(BaseSettings):
    DATABASE_SYNC_URL: str = "postgresql://parksense_user:parksense_secret_2024@db:5432/parksense"
    ROBOFLOW_API_KEY: str = ""
    YOLO_MODEL_PATH: str = "/app/models/parksense_yolov8.pt"
    ENVIRONMENT: str = "development"
    LOG_LEVEL: str = "INFO"

    # CIS Weights
    CIS_W1: float = 0.30   # duration
    CIS_W2: float = 0.25   # zone severity
    CIS_W3: float = 0.25   # recurrence
    CIS_W4: float = 0.20   # peak hour

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


@lru_cache()
def get_settings() -> MLSettings:
    return MLSettings()
