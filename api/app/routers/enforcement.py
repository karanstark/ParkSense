from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from datetime import datetime, timedelta
import io

from app.core.database import get_db
from app.models.enforcement import EnforcementPriority
from app.models.hotspot import Hotspot
from app.schemas.enforcement import EnforcementPriorityOut, DeployRequest

router = APIRouter()


@router.get("/priorities/", response_model=list[EnforcementPriorityOut])
async def get_priorities(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(EnforcementPriority, Hotspot)
        .join(Hotspot, EnforcementPriority.hotspot_id == Hotspot.id, isouter=True)
        .order_by(desc(EnforcementPriority.priority_level), desc(EnforcementPriority.created_at))
        .limit(20)
    )
    rows = result.all()
    out = []
    for ep, h in rows:
        d = EnforcementPriorityOut.model_validate(ep)
        if h:
            d.area = h.area
            d.ward = h.ward
        out.append(d)
    return out


@router.get("/recommendations/", response_model=list[EnforcementPriorityOut])
async def get_recommendations(area: str = None, db: AsyncSession = Depends(get_db)):
    query = (
        select(EnforcementPriority, Hotspot)
        .join(Hotspot, EnforcementPriority.hotspot_id == Hotspot.id, isouter=True)
        .order_by(desc(EnforcementPriority.priority_level))
    )
    if area:
        query = query.where(Hotspot.area == area)
    result = await db.execute(query.limit(10))
    rows = result.all()
    out = []
    for ep, h in rows:
        d = EnforcementPriorityOut.model_validate(ep)
        if h:
            d.area = h.area
            d.ward = h.ward
        out.append(d)
    return out


@router.post("/{priority_id}/deploy/")
async def deploy_officers(priority_id: int, officer_count: int = 1, db: AsyncSession = Depends(get_db)):
    return {"success": True, "deployment_id": priority_id, "officers": officer_count}


@router.get("/deployment-logs/")
async def deployment_logs():
    return []


@router.get("/report/pdf/")
async def pdf_report():
    content = b"%PDF-1.4 mock enforcement report"
    return StreamingResponse(
        iter([content]),
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=enforcement_report.pdf"},
    )
