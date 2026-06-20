from pydantic import BaseModel
from typing import Optional


class TrendDataOut(BaseModel):
    timestamp: str
    count: int
    avg_cis: float
    area: Optional[str] = None


class HourlyStatsOut(BaseModel):
    hour: int
    count: int
    avg_cis: float
    peak: bool


class AreaStatsOut(BaseModel):
    area: str
    total_violations: int
    avg_cis: float
    top_violation_type: str
    hotspot_count: int
    trend: str
    change_pct: float
