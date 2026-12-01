from datetime import datetime

from sqlalchemy import Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from .database import Base


class Store(Base):
    __tablename__ = "stores"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True, nullable=False)

    events = relationship("CountEvent", back_populates="store")


class CountEvent(Base):
    __tablename__ = "count_events"

    id = Column(Integer, primary_key=True, index=True)
    store_id = Column(Integer, ForeignKey("stores.id"), nullable=False)
    direction = Column(String, nullable=False)  # "in" or "out"
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)

    store = relationship("Store", back_populates="events")
