from sqlalchemy import Column, Integer, String, Numeric, Date, DateTime, UniqueConstraint
from sqlalchemy.sql import func
from app.core.database import Base


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)
    area = Column(String(100), nullable=False, index=True)
    predicted_date = Column(Date, nullable=False)
    predicted_hour = Column(Integer, nullable=False)
    predicted_violations = Column(Integer, nullable=False)
    confidence_score = Column(Numeric(5, 3), nullable=True)
    model_version = Column(String(20), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        UniqueConstraint("area", "predicted_date", "predicted_hour", "model_version"),
    )
