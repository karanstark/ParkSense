from sqlalchemy import Column, Integer, Text, DateTime, ForeignKey
from sqlalchemy.sql import func
from app.core.database import Base


class EnforcementPriority(Base):
    __tablename__ = "enforcement_priorities"

    id = Column(Integer, primary_key=True, index=True)
    hotspot_id = Column(Integer, ForeignKey("hotspots.id", ondelete="CASCADE"), nullable=True)
    priority_level = Column(Integer, nullable=False)
    recommended_officers = Column(Integer, default=1)
    recommended_time = Column(DateTime(timezone=True), nullable=True)
    reason = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
