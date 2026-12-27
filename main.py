from pathlib import Path

import psycopg
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pydantic import AwareDatetime, BaseModel, Field

from db import connect

app = FastAPI(title="Safety Check-in")
PAGE = Path(__file__).parent / "static" / "index.html"


class Trip(BaseModel):
    user_id: int
    destination: str
    expected_at: AwareDatetime  # must include a time zone


class Sos(BaseModel):
    user_id: int
    # optional: SOS must work even without location
    lat: float | None = Field(None, ge=-90, le=90)
    lng: float | None = Field(None, ge=-180, le=180)
    accuracy: float | None = Field(None, ge=0)  # metres


@app.get("/")
def home():
    return FileResponse(PAGE)


def insert_trip(query, values):
    try:
        with connect() as conn:
            return conn.execute(query, values).fetchone()[0]
    except psycopg.errors.ForeignKeyViolation:
        raise HTTPException(404, "User not found")


@app.post("/trips", status_code=201)
def start_trip(trip: Trip):
    trip_id = insert_trip(
        "INSERT INTO trips (user_id, destination, expected_at) "
        "VALUES (%s, %s, %s) RETURNING id",
        (trip.user_id, trip.destination, trip.expected_at),
    )
    return {"trip_id": trip_id, "status": "active"}


@app.post("/sos", status_code=201)
def send_sos(sos: Sos):
    trip_id = insert_trip(
        "INSERT INTO trips (user_id, destination, expected_at, status, is_sos, "
        "lat, lng, accuracy) "
        "VALUES (%s, 'SOS', now(), 'overdue', true, %s, %s, %s) RETURNING id",
        (sos.user_id, sos.lat, sos.lng, sos.accuracy),
    )
    return {"trip_id": trip_id, "status": "overdue"}


@app.post("/trips/{trip_id}/safe")
def mark_safe(trip_id: int):
    with connect() as conn:
        row = conn.execute(
            "UPDATE trips SET status = 'safe' "
            "WHERE id = %s AND status <> 'safe' RETURNING id",
            (trip_id,),
        ).fetchone()
    if row is None:
        raise HTTPException(404, "No open trip with this id")
    return {"trip_id": row[0], "status": "safe"}
