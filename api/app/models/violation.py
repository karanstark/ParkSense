from sqlalchemy import Column, BigInteger, String, Integer, Float, Numeric, DateTime, Text
from sqlalchemy.sql import func
from app.core.database import Base


class Violation(Base):
    __tablename__ = "violations"

    # Use Integer (maps to autoincrement in SQLite) instead of BigInteger
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    violation_id = Column(String(50), unique=True, nullable=False, index=True)
    timestamp = Column(DateTime(timezone=True), nullable=False, index=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    address = Column(Text, nullable=True)
    area = Column(String(100), nullable=True, index=True)
    ward = Column(String(100), nullable=True, index=True)
    vehicle_type = Column(String(50), nullable=True)
    vehicle_number = Column(String(20), nullable=True)
    violation_type = Column(String(100), nullable=True)
    duration_minutes = Column(Integer, nullable=True)
    officer_id = Column(String(50), nullable=True)
    fine_amount = Column(Numeric(10, 2), nullable=True)
    status = Column(String(20), default="pending", nullable=False)
    cis_score = Column(Numeric(5, 3), nullable=True)
    image_path = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
