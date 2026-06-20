from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class EnforcementPriorityOut(BaseModel):
    id: int
    hotspot_id: Optional[int] = None
    area: Optional[str] = None
    ward: Optional[str] = None
    priority_level: int
    recommended_officers: int
    recommended_time: Optional[datetime] = None
    reason: Optional[str] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class DeployRequest(BaseModel):
    priority_id: int
    officer_count: int
