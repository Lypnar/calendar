from datetime import datetime
from typing import Optional
from pydantic import BaseModel


class EventCreate(BaseModel):
    """Что принимаем от фронтенда при создании события."""
    title: str
    description: str = ""
    event_time: datetime
    reminder_time: Optional[datetime] = None


class EventOut(BaseModel):
    """Что отдаём фронтенду."""
    id: int
    title: str
    description: str
    event_time: datetime
    reminder_time: Optional[datetime]
    notified: bool

    class Config:
        from_attributes = True  # Pydantic v2 — читает из ORM-объектов