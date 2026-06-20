"""
Seed 500 synthetic violations + enforcement priorities for demo.
Run: python -m app.scripts.seed_data
"""
import asyncio
import random
import uuid
from datetime import datetime, timedelta
from sqlalchemy import select
from app.core.database import AsyncSessionLocal, create_tables
from app.models.violation import Violation
from app.models.hotspot import Hotspot
from app.models.enforcement import EnforcementPriority
from app.models.user import User
from app.core.security import get_password_hash

AREAS = ["Sitabuldi", "Dharampeth", "Itwari", "Sadar Bazar", "Ramdaspeth", "Manewada", "Nagpur Central"]
WARDS = ["Ward-10", "Ward-12", "Ward-5", "Ward-8", "Ward-14", "Ward-3", "Ward-7"]
VEHICLE_TYPES = ["car", "bike", "truck", "auto", "bus"]
VIOLATION_TYPES = ["No Parking", "Expired Meter", "Double Parking", "Blocking Driveway", "Footpath Parking"]
STATUSES = ["pending", "confirmed", "resolved", "disputed"]
BASE_LAT, BASE_LNG = 21.1458, 79.0882

HOTSPOT_SEEDS = [
    {"area": "Sitabuldi",      "ward": "Ward-10", "lat": 21.1458, "lng": 79.0882, "radius": 200, "peak_hour": 10, "peak_day": "Monday"},
    {"area": "Dharampeth",     "ward": "Ward-12", "lat": 21.1390, "lng": 79.0600, "radius": 150, "peak_hour": 9,  "peak_day": "Tuesday"},
    {"area": "Itwari",         "ward": "Ward-5",  "lat": 21.1540, "lng": 79.1020, "radius": 180, "peak_hour": 11, "peak_day": "Wednesday"},
    {"area": "Sadar Bazar",    "ward": "Ward-8",  "lat": 21.1498, "lng": 79.0922, "radius": 160, "peak_hour": 12, "peak_day": "Saturday"},
    {"area": "Ramdaspeth",     "ward": "Ward-14", "lat": 21.1360, "lng": 79.0630, "radius": 120, "peak_hour": 8,  "peak_day": "Friday"},
]


async def seed():
    await create_tables()
    async with AsyncSessionLocal() as db:
        # ── Seed default admin user ────────────────────────────
        existing_admin = (await db.execute(select(User).where(User.username == "admin"))).scalar_one_or_none()
        if not existing_admin:
            admin = User(
                username="admin",
                email="admin@parksense.ai",
                hashed_password=get_password_hash("Admin@ParkSense2024!"),
                role="admin",
                is_active=True,
            )
            supervisor = User(
                username="supervisor1",
                email="supervisor1@parksense.ai",
                hashed_password=get_password_hash("Admin@ParkSense2024!"),
                role="supervisor",
                is_active=True,
            )
            db.add_all([admin, supervisor])
            await db.commit()
            print("Default users seeded (admin, supervisor1).")

        # ── Seed hotspots ──────────────────────────────────────
        existing_hotspot = (await db.execute(select(Hotspot))).scalars().first()
        if not existing_hotspot:
            for h in HOTSPOT_SEEDS:
                db.add(Hotspot(
                    area=h["area"], ward=h["ward"],
                    center_lat=h["lat"], center_lng=h["lng"],
                    radius_meters=h["radius"],
                    peak_hour=h["peak_hour"], peak_day=h["peak_day"],
                    violation_count=0, is_active=True,
                ))
            await db.commit()
            print("Hotspots seeded.")

        # ── Check if violations already seeded ─────────────────
        count = (await db.execute(select(Violation))).scalars().first()
        if count:
            print("Violations already seeded. Skipping.")
            return

        print("Seeding 500 violations...")
        violations = []
        now = datetime.utcnow()
        for i in range(500):
            area_idx = random.randint(0, len(AREAS) - 1)
            cis = round(random.uniform(0.1, 1.0), 3)
            ts = now - timedelta(days=random.randint(0, 30), hours=random.randint(0, 23))
            v = Violation(
                violation_id=f"VIO-{uuid.uuid4().hex[:10].upper()}",
                timestamp=ts,
                latitude=BASE_LAT + random.uniform(-0.05, 0.05),
                longitude=BASE_LNG + random.uniform(-0.05, 0.05),
                address=f"{random.randint(1, 99)}, Main Rd, {AREAS[area_idx]}",
                area=AREAS[area_idx],
                ward=WARDS[area_idx],
                vehicle_type=random.choice(VEHICLE_TYPES),
                vehicle_number=f"MH{random.randint(10,49):02d}AB{random.randint(1000,9999):04d}",
                violation_type=random.choice(VIOLATION_TYPES),
                duration_minutes=random.randint(5, 180),
                officer_id=f"OFC-{random.randint(1, 20):03d}",
                fine_amount=random.choice([200, 500, 1000, 1500, 2000]),
                status=random.choice(STATUSES),
                cis_score=cis,
            )
            violations.append(v)

        db.add_all(violations)
        await db.commit()
        print("Violations seeded.")

        # ── Update hotspot violation counts ────────────────────
        from sqlalchemy import func
        hotspots = (await db.execute(select(Hotspot))).scalars().all()
        for h in hotspots:
            result = await db.execute(
                select(func.count(Violation.id), func.avg(Violation.cis_score))
                .where(Violation.area == h.area)
            )
            row = result.first()
            h.violation_count = row[0] or 0
            h.avg_cis_score = round(float(row[1] or 0), 3) if row[1] else None
        await db.commit()

        # ── Seed enforcement priorities ────────────────────────
        hotspots = (await db.execute(select(Hotspot))).scalars().all()
        for h in hotspots:
            priority = EnforcementPriority(
                hotspot_id=h.id,
                priority_level=random.randint(3, 5),
                recommended_officers=random.randint(2, 5),
                recommended_time=datetime.utcnow() + timedelta(hours=random.randint(1, 8)),
                reason=f"High violation density in {h.area}. Peak hour: {h.peak_hour}:00.",
            )
            db.add(priority)
        await db.commit()
        print("Enforcement priorities seeded.")
        print("Seeding complete!")


if __name__ == "__main__":
    asyncio.run(seed())
