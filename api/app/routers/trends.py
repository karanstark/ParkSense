from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from typing import Optional
from datetime import datetime, timedelta

from app.core.database import get_db
from app.models.violation import Violation
from app.schemas.trends import TrendDataOut, HourlyStatsOut

router = APIRouter()


@router.get("/")
async def get_trends(
    granularity: str = Query("daily", enum=["hourly", "daily", "weekly"]),
    area: Optional[str] = None,
    days: int = Query(30, ge=1, le=365),
    db: AsyncSession = Depends(get_db),
):
    since = datetime.utcnow() - timedelta(days=days)
    query = select(Violation).where(Violation.timestamp >= since)
    if area:
        query = query.where(Violation.area == area)
    result = await db.execute(query)
    violations = result.scalars().all()

    from collections import defaultdict
    buckets: dict = defaultdict(list)
    for v in violations:
        if granularity == "hourly":
            # Key: YYYY-MM-DD HH:00
            key = v.timestamp.strftime("%Y-%m-%d %H:00")
        elif granularity == "weekly":
            # Key: ISO week start (Monday)
            week_start = v.timestamp - timedelta(days=v.timestamp.weekday())
            key = week_start.strftime("%Y-%m-%d")
        else:
            # daily (default)
            key = v.timestamp.strftime("%Y-%m-%d")
        buckets[key].append(float(v.cis_score or 0))

    return [
        {
            "timestamp": k,
            "count": len(vs),
            "avg_cis": round(sum(vs) / len(vs), 3) if vs else 0.0,
        }
        for k, vs in sorted(buckets.items())
    ]


@router.get("/peak-hours/", response_model=list[HourlyStatsOut])
async def peak_hours(area: Optional[str] = None, db: AsyncSession = Depends(get_db)):
    query = select(
        func.extract("hour", Violation.timestamp).label("h"),
        func.count(Violation.id).label("cnt"),
        func.avg(Violation.cis_score).label("avg_cis"),
    ).group_by("h").order_by("h")
    if area:
        query = query.where(Violation.area == area)
    result = await db.execute(query)
    rows = result.all()
    if not rows:
        return [HourlyStatsOut(hour=h, count=0, avg_cis=0.0, peak=False) for h in range(24)]
    max_cnt = max(r.cnt for r in rows)
    data = {int(r.h): r for r in rows}
    return [
        HourlyStatsOut(
            hour=h,
            count=data[h].cnt if h in data else 0,
            avg_cis=round(float(data[h].avg_cis or 0), 3) if h in data else 0.0,
            peak=(data[h].cnt == max_cnt) if h in data else False,
        )
        for h in range(24)
    ]


@router.get("/vehicle-breakdown/")
async def vehicle_breakdown(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(
            Violation.vehicle_type,
            func.count(Violation.id).label("cnt"),
        )
        .where(Violation.vehicle_type.isnot(None))
        .group_by(Violation.vehicle_type)
        .order_by(desc("cnt"))
    )
    rows = result.all()
    total = sum(r.cnt for r in rows) or 1
    return [
        {
            "vehicle_type": r.vehicle_type,
            "count": r.cnt,
            "percentage": round((r.cnt / total) * 100, 1),
        }
        for r in rows
    ]


@router.get("/by-area/")
async def by_area(db: AsyncSession = Depends(get_db)):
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
