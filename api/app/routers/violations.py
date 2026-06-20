from fastapi import APIRouter, Depends, Query, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc, and_
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime, date, timedelta
import csv
import io
import uuid

from app.core.database import get_db
from app.models.violation import Violation
from app.models.hotspot import Hotspot
from app.schemas.violation import (
    ViolationCreate, ViolationOut, ViolationUpdate,
    ViolationStats, PaginatedViolations, CalendarData
)

router = APIRouter()


def compute_cis(duration: int, zone_score: float, recurrence: int, is_peak: bool, settings=None) -> float:
    """Composite Infringement Score (0-1)."""
    w1, w2, w3, w4 = 0.30, 0.25, 0.25, 0.20
    d = min(duration / 120.0, 1.0) if duration else 0.0
    z = min(zone_score, 1.0)
    r = min(recurrence / 5.0, 1.0)
    p = 1.0 if is_peak else 0.0
    return round(w1 * d + w2 * z + w3 * r + w4 * p, 3)


@router.get("/", response_model=PaginatedViolations)
async def list_violations(
    area: Optional[str] = None,
    ward: Optional[str] = None,
    vehicle_type: Optional[str] = None,
    violation_type: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    filters = []
    if area:
        filters.append(Violation.area == area)
    if ward:
        filters.append(Violation.ward == ward)
    if vehicle_type:
        filters.append(Violation.vehicle_type == vehicle_type)
    if violation_type:
        filters.append(Violation.violation_type == violation_type)
    if status:
        filters.append(Violation.status == status)
    if date_from:
        filters.append(Violation.timestamp >= datetime.fromisoformat(date_from))
    if date_to:
        filters.append(Violation.timestamp <= datetime.fromisoformat(date_to))
    if search:
        filters.append(Violation.vehicle_number.ilike(f"%{search}%"))

    query = select(Violation)
    if filters:
        query = query.where(and_(*filters))
    query = query.order_by(desc(Violation.timestamp))

    count_query = select(func.count()).select_from(Violation)
    if filters:
        count_query = count_query.where(and_(*filters))

    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    offset = (page - 1) * page_size
    result = await db.execute(query.offset(offset).limit(page_size))
    violations = result.scalars().all()

    return PaginatedViolations(
        data=[ViolationOut.model_validate(v) for v in violations],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=max(1, (total + page_size - 1) // page_size),
    )


@router.post("/", response_model=ViolationOut, status_code=201)
async def create_violation(payload: ViolationCreate, db: AsyncSession = Depends(get_db)):
    v = Violation(
        violation_id=payload.violation_id or f"VIO-{uuid.uuid4().hex[:10].upper()}",
        timestamp=payload.timestamp or datetime.utcnow(),
        latitude=payload.latitude,
        longitude=payload.longitude,
        address=payload.address,
        area=payload.area,
        ward=payload.ward,
        vehicle_type=payload.vehicle_type,
        vehicle_number=payload.vehicle_number,
        violation_type=payload.violation_type,
        duration_minutes=payload.duration_minutes,
        officer_id=payload.officer_id,
        fine_amount=payload.fine_amount,
        status=payload.status or "pending",
        cis_score=payload.cis_score,
        image_path=payload.image_path,
    )
    db.add(v)
    await db.commit()
    await db.refresh(v)
    return ViolationOut.model_validate(v)


@router.get("/stats/", response_model=ViolationStats)
async def get_stats(db: AsyncSession = Depends(get_db)):
    today = date.today()
    yesterday = today - timedelta(days=1)

    total = (await db.execute(select(func.count(Violation.id)))).scalar_one()
    today_count = (await db.execute(
        select(func.count(Violation.id)).where(func.date(Violation.timestamp) == today)
    )).scalar_one()
    yesterday_count = (await db.execute(
        select(func.count(Violation.id)).where(func.date(Violation.timestamp) == yesterday)
    )).scalar_one()
    pending = (await db.execute(
        select(func.count(Violation.id)).where(Violation.status == "pending")
    )).scalar_one()
    avg_cis_row = (await db.execute(select(func.avg(Violation.cis_score)))).scalar_one()
    avg_cis = float(avg_cis_row or 0.0)
    collection = (await db.execute(
        select(func.sum(Violation.fine_amount)).where(Violation.status == "resolved")
    )).scalar_one()
    active_hotspots = (await db.execute(
        select(func.count(Hotspot.id)).where(Hotspot.is_active == True)
    )).scalar_one()

    # Top area
    top_area_row = await db.execute(
        select(Violation.area, func.count(Violation.id).label("cnt"))
        .where(Violation.area.isnot(None))
        .group_by(Violation.area)
        .order_by(desc("cnt"))
        .limit(1)
    )
    top = top_area_row.first()
    top_area = top[0] if top else "N/A"

    change_pct = 0.0
    if yesterday_count > 0:
        change_pct = round(((today_count - yesterday_count) / yesterday_count) * 100, 1)

    return ViolationStats(
        total_violations=total,
        active_hotspots=active_hotspots,
        avg_cis=round(avg_cis, 3),
        top_area=top_area,
        violations_today=today_count,
        violations_change_pct=change_pct,
        hotspots_change=0,
        cis_change=0.0,
        officers_deployed=5,
        pending_violations=pending,
        issued_fines=total - pending,
        collection_amount=float(collection or 0.0),
    )


@router.get("/export/")
async def export_csv(
    area: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    filters = []
    if area:
        filters.append(Violation.area == area)
    if date_from:
        filters.append(Violation.timestamp >= datetime.fromisoformat(date_from))
    if date_to:
        filters.append(Violation.timestamp <= datetime.fromisoformat(date_to))

    query = select(Violation).order_by(desc(Violation.timestamp))
    if filters:
        query = query.where(and_(*filters))
    result = await db.execute(query.limit(5000))
    violations = result.scalars().all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["id", "violation_id", "timestamp", "area", "ward", "vehicle_type",
                     "vehicle_number", "violation_type", "status", "fine_amount", "cis_score"])
    for v in violations:
        writer.writerow([v.id, v.violation_id, v.timestamp, v.area, v.ward,
                         v.vehicle_type, v.vehicle_number, v.violation_type,
                         v.status, v.fine_amount, v.cis_score])
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=violations.csv"},
    )


@router.get("/calendar/")
async def calendar_heatmap(
    year: Optional[int] = None,
    month: Optional[int] = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(
        func.date(Violation.timestamp).label("d"),
        func.count(Violation.id).label("cnt"),
        func.avg(Violation.cis_score).label("avg_cis"),
    ).group_by(func.date(Violation.timestamp)).order_by("d")

    if year:
        query = query.where(func.extract("year", Violation.timestamp) == year)
    if month:
        query = query.where(func.extract("month", Violation.timestamp) == month)

    result = await db.execute(query)
    rows = result.all()
    return [{"date": str(r.d), "count": r.cnt, "avg_cis": float(r.avg_cis or 0)} for r in rows]


@router.get("/area-stats/")
async def area_stats(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(
            Violation.area,
            func.count(Violation.id).label("total"),
            func.avg(Violation.cis_score).label("avg_cis"),
        )
        .where(Violation.area.isnot(None))
        .group_by(Violation.area)
        .order_by(desc("total"))
        .limit(10)
    )
    rows = result.all()
    return [
        {
            "area": r.area,
            "total_violations": r.total,
            "avg_cis": round(float(r.avg_cis or 0), 3),
            "top_violation_type": "No Parking",
            "hotspot_count": 1,
            "trend": "stable",
            "change_pct": 0.0,
        }
        for r in rows
    ]


@router.get("/{violation_id}", response_model=ViolationOut)
async def get_violation(violation_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Violation).where(Violation.id == violation_id))
    v = result.scalar_one_or_none()
    if not v:
        raise HTTPException(status_code=404, detail="Violation not found")
    return ViolationOut.model_validate(v)
