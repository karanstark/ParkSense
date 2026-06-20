from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from decimal import Decimal


class HotspotOut(BaseModel):
    id: int
    area: Optional[str] = None
    ward: Optional[str] = None
    center_lat: Optional[float] = None
    center_lng: Optional[float] = None
    radius_meters: Optional[int] = None
    violation_count: Optional[int] = None
    avg_cis_score: Optional[Decimal] = None
    peak_hour: Optional[int] = None
    peak_day: Optional[str] = None
    is_active: bool = True
    last_updated: Optional[datetime] = None

    model_config = {"from_attributes": True}


class HeatmapPoint(BaseModel):
    lat: float
    lng: float
    intensity: float
