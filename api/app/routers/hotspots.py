from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from typing import Optional
from datetime import datetime, timedelta

from app.core.database import get_db
from app.models.hotspot import Hotspot
from app.models.violation import Violation
from app.schemas.hotspot import HotspotOut, HeatmapPoint

router = APIRouter()


@router.get("/", response_model=list[HotspotOut])
async def list_hotspots(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Hotspot).where(Hotspot.is_active == True).order_by(desc(Hotspot.violation_count))
    )
    return [HotspotOut.model_validate(h) for h in result.scalars().all()]


@router.get("/heatmap/", response_model=list[HeatmapPoint])
async def get_heatmap(
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(Violation.latitude, Violation.longitude, Violation.cis_score).where(
        Violation.latitude.isnot(None), Violation.longitude.isnot(None)
    )
    if date_from:
        query = query.where(Violation.timestamp >= datetime.fromisoformat(date_from))
    if date_to:
        query = query.where(Violation.timestamp <= datetime.fromisoformat(date_to))

    result = await db.execute(query.limit(2000))
    rows = result.all()
    return [
        HeatmapPoint(lat=r.latitude, lng=r.longitude, intensity=float(r.cis_score or 0.5))
        for r in rows
    ]


@router.get("/geojson/")
async def get_geojson(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Hotspot).where(Hotspot.is_active == True)
    )
    hotspots = result.scalars().all()
    features = []
    for h in hotspots:
        if h.center_lat and h.center_lng:
            features.append({
                "type": "Feature",
                "geometry": {"type": "Point", "coordinates": [h.center_lng, h.center_lat]},
                "properties": {
                    "id": h.id, "area": h.area, "ward": h.ward,
                    "violation_count": h.violation_count,
                    "avg_cis_score": float(h.avg_cis_score or 0),
                    "peak_hour": h.peak_hour, "peak_day": h.peak_day,
                    "radius_meters": h.radius_meters,
                }
            })
    return {"type": "FeatureCollection", "features": features}


@router.get("/{hotspot_id}", response_model=HotspotOut)
async def get_hotspot(hotspot_id: int, db: AsyncSession = Depends(get_db)):
    from fastapi import HTTPException
    result = await db.execute(select(Hotspot).where(Hotspot.id == hotspot_id))
    h = result.scalar_one_or_none()
    if not h:
        raise HTTPException(status_code=404, detail="Hotspot not found")
    return HotspotOut.model_validate(h)
