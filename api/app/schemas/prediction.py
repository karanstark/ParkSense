from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional
from decimal import Decimal


class PredictionOut(BaseModel):
    id: int
    area: str
    predicted_date: date
    predicted_hour: int
    predicted_violations: int
    confidence_score: Optional[Decimal] = None
    model_version: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class PredictionSeriesOut(BaseModel):
    date: str
    predicted: int
    lower_bound: int
    upper_bound: int
    confidence: float
