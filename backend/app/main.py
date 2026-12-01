import json
from datetime import date
from typing import Dict

import cv2
import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine
from .detector import PersonCounter
from .models import CountEvent, Store

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Kamera - mijozlar hisoblagichi")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

counters: Dict[str, PersonCounter] = {}


def get_counter(store_name: str) -> PersonCounter:
    if store_name not in counters:
        counters[store_name] = PersonCounter()
    return counters[store_name]


def get_or_create_store(db: Session, name: str) -> Store:
    store = db.query(Store).filter(Store.name == name).first()
    if not store:
        store = Store(name=name)
        db.add(store)
        db.commit()
        db.refresh(store)
    return store


@app.get("/api/stores")
def list_stores():
    db = SessionLocal()
    try:
        return [{"id": s.id, "name": s.name} for s in db.query(Store).all()]
    finally:
        db.close()


@app.get("/api/stores/{store_name}/stats")
def store_stats(store_name: str):
    db = SessionLocal()
    try:
        store = db.query(Store).filter(Store.name == store_name).first()
        if not store:
            return {
                "name": store_name,
                "in_count": 0,
                "out_count": 0,
                "today_in": 0,
                "today_out": 0,
            }

        today = date.today()
        today_events = [e for e in store.events if e.timestamp.date() == today]

        return {
            "name": store_name,
            "in_count": sum(1 for e in store.events if e.direction == "in"),
            "out_count": sum(1 for e in store.events if e.direction == "out"),
            "today_in": sum(1 for e in today_events if e.direction == "in"),
            "today_out": sum(1 for e in today_events if e.direction == "out"),
        }
    finally:
        db.close()


@app.websocket("/ws/stream/{store_name}")
async def stream_endpoint(websocket: WebSocket, store_name: str):
    await websocket.accept()
    counter = get_counter(store_name)
    db = SessionLocal()
    store = get_or_create_store(db, store_name)

    try:
        while True:
            data = await websocket.receive_bytes()
            frame = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_COLOR)
            if frame is None:
                continue

            result = counter.process_frame(frame)

            for direction in result["events"]:
                db.add(CountEvent(store_id=store.id, direction=direction))
            if result["events"]:
                db.commit()

            await websocket.send_text(json.dumps(result))
    except WebSocketDisconnect:
        pass
    finally:
        db.close()
