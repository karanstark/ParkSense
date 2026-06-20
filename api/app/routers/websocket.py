from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from typing import Set
import asyncio
import json
import random
from datetime import datetime

router = APIRouter()

connected_clients: Set[WebSocket] = set()


async def send_to_all(message: dict):
    disconnected = set()
    for ws in connected_clients:
        try:
            await ws.send_json(message)
        except Exception:
            disconnected.add(ws)
    connected_clients.difference_update(disconnected)


def generate_mock_violation() -> dict:
    areas = ["Sitabuldi", "Dharampeth", "Itwari", "Sadar Bazar", "Ramdaspeth"]
    vehicle_types = ["car", "bike", "truck", "auto", "bus"]
    violation_types = ["No Parking", "Expired Meter", "Double Parking", "Blocking Driveway"]
    area = random.choice(areas)
    cis = round(random.uniform(0.1, 1.0), 3)
    return {
        "id": random.randint(1, 99999),
        "violation_id": f"VIO-{datetime.now().strftime('%Y%m%d%H%M%S')}-{random.randint(100,999)}",
        "timestamp": datetime.utcnow().isoformat(),
        "latitude": 21.1458 + random.uniform(-0.05, 0.05),
        "longitude": 79.0882 + random.uniform(-0.05, 0.05),
        "address": f"{random.randint(1,99)}, Main Rd, {area}",
        "area": area,
        "ward": f"Ward-{random.randint(1, 20)}",
        "vehicle_type": random.choice(vehicle_types),
        "vehicle_number": f"MH{random.randint(10,49):02d}AB{random.randint(1000,9999):04d}",
        "violation_type": random.choice(violation_types),
        "duration_minutes": random.randint(5, 120),
        "fine_amount": random.choice([200, 500, 1000, 1500, 2000]),
        "status": "pending",
        "cis_score": cis,
        "cis_category": "CRITICAL" if cis >= 0.75 else "HIGH" if cis >= 0.5 else "MEDIUM" if cis >= 0.25 else "LOW",
    }


@router.websocket("/ws/violations/")
async def violations_ws(websocket: WebSocket):
    await websocket.accept()
    connected_clients.add(websocket)
    try:
        while True:
            # Wait for heartbeat or push violations periodically
            try:
                data = await asyncio.wait_for(websocket.receive_text(), timeout=8.0)
                msg = json.loads(data)
                if msg.get("type") == "heartbeat":
                    await websocket.send_json({"type": "heartbeat", "timestamp": datetime.utcnow().isoformat()})
            except asyncio.TimeoutError:
                # Push a mock violation every ~8 seconds
                violation = generate_mock_violation()
                await websocket.send_json({
                    "type": "new_violation",
                    "data": violation,
                    "timestamp": datetime.utcnow().isoformat(),
                })
            except Exception:
                break
    except WebSocketDisconnect:
        pass
    finally:
        connected_clients.discard(websocket)


@router.websocket("/ws/dashboard/")
async def dashboard_ws(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            await asyncio.sleep(15)
            await websocket.send_json({
                "type": "stats_update",
                "data": {
                    "violations_today": random.randint(40, 120),
                    "active_hotspots": random.randint(3, 8),
                    "officers_deployed": random.randint(3, 10),
                },
                "timestamp": datetime.utcnow().isoformat(),
            })
    except WebSocketDisconnect:
        pass
