from sqlalchemy import Column, Integer, String, Float, Numeric, Boolean, DateTime
from sqlalchemy.sql import func
from app.core.database import Base


class Hotspot(Base):
    __tablename__ = "hotspots"

    id = Column(Integer, primary_key=True, index=True)
    area = Column(String(100), nullable=True)
    ward = Column(String(100), nullable=True)
    # Lat/lng stored as plain floats for ORM compatibility.
    # The SQL schema also has a PostGIS center_location geography column
    # (populated by init.sql) which is used for spatial queries.
    center_lat = Column(Float, nullable=True)
    center_lng = Column(Float, nullable=True)
    radius_meters = Column(Integer, default=100)
    violation_count = Column(Integer, default=0)
    avg_cis_score = Column(Numeric(5, 3), nullable=True)
    peak_hour = Column(Integer, nullable=True)
    peak_day = Column(String(20), nullable=True)
    last_updated = Column(DateTime(timezone=True), server_default=func.now())
    is_active = Column(Boolean, default=True)
