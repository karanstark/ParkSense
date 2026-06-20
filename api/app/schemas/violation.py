from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List
from decimal import Decimal


class ViolationCreate(BaseModel):
    violation_id: Optional[str] = None
    timestamp: Optional[datetime] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    address: Optional[str] = None
    area: Optional[str] = None
    ward: Optional[str] = None
    vehicle_type: Optional[str] = None
    vehicle_number: Optional[str] = None
    violation_type: Optional[str] = None
    duration_minutes: Optional[int] = None
    officer_id: Optional[str] = None
    fine_amount: Optional[float] = None
    status: Optional[str] = "pending"
    cis_score: Optional[float] = None
    image_path: Optional[str] = None


class ViolationUpdate(BaseModel):
    status: Optional[str] = None
    fine_amount: Optional[float] = None
    officer_id: Optional[str] = None
    cis_score: Optional[float] = None
    violation_type: Optional[str] = None


class ViolationOut(BaseModel):
    id: int
    violation_id: str
    timestamp: datetime
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    address: Optional[str] = None
    area: Optional[str] = None
    ward: Optional[str] = None
    vehicle_type: Optional[str] = None
    vehicle_number: Optional[str] = None
    violation_type: Optional[str] = None
    duration_minutes: Optional[int] = None
    officer_id: Optional[str] = None
    fine_amount: Optional[Decimal] = None
    status: str
    cis_score: Optional[Decimal] = None
    cis_category: Optional[str] = None
    image_path: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}

    @classmethod
    def model_validate(cls, obj, **kwargs):  # type: ignore[override]
        instance = super().model_validate(obj, **kwargs)
        # Compute cis_category if not stored on the model
        if instance.cis_category is None and instance.cis_score is not None:
            score = float(instance.cis_score)
            if score >= 0.75:
                instance.cis_category = "CRITICAL"
            elif score >= 0.5:
                instance.cis_category = "HIGH"
            elif score >= 0.25:
                instance.cis_category = "MEDIUM"
            else:
                instance.cis_category = "LOW"
        return instance


class PaginatedViolations(BaseModel):
    data: List[ViolationOut]
    total: int
    page: int
    page_size: int
    total_pages: int


class ViolationStats(BaseModel):
    total_violations: int
    active_hotspots: int
    avg_cis: float
    top_area: str
    violations_today: int
    violations_change_pct: float
    hotspots_change: int
    cis_change: float
    officers_deployed: int
    pending_violations: int
    issued_fines: int
    collection_amount: float


class CalendarData(BaseModel):
    date: str
    count: int
    avg_cis: float
