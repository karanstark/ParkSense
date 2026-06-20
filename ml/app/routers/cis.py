from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional
from app.cis.calculator import compute_cis

router = APIRouter()


class CISRequest(BaseModel):
    duration_minutes: int = 0
    zone_type: str = "default"
    recurrence_count: int = 0
    hour_of_day: int = 12


class CISResponse(BaseModel):
    cis_score: float
    cis_category: str
    breakdown: dict


@router.post("/calculate", response_model=CISResponse, summary="Calculate CIS score for a violation")
async def calculate_cis(req: CISRequest):
    from app.config import get_settings
    settings = get_settings()

    score, category = compute_cis(
        duration_minutes=req.duration_minutes,
        zone_type=req.zone_type,
        recurrence_count=req.recurrence_count,
        hour_of_day=req.hour_of_day,
    )

    d = min(req.duration_minutes / 120.0, 1.0)
    from app.cis.calculator import ZONE_SEVERITY, PEAK_HOURS
    z = ZONE_SEVERITY.get(req.zone_type.lower(), ZONE_SEVERITY["default"])
    r = min(req.recurrence_count / 5.0, 1.0)
    p = 1.0 if req.hour_of_day in PEAK_HOURS else 0.0

    return CISResponse(
        cis_score=score,
        cis_category=category,
        breakdown={
            "duration_score": round(d, 3),
            "zone_score": round(z, 3),
            "recurrence_score": round(r, 3),
            "peak_hour_score": round(p, 3),
            "weights": {
                "w1_duration": settings.CIS_W1,
                "w2_zone": settings.CIS_W2,
                "w3_recurrence": settings.CIS_W3,
                "w4_peak": settings.CIS_W4,
            },
        },
    )
