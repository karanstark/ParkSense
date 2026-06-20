from fastapi import APIRouter, UploadFile, File, HTTPException
from typing import Optional
import random
import time

router = APIRouter()


@router.post("/")
async def detect_violation(image: UploadFile = File(...)):
    """Mock YOLOv8 detection endpoint - replace with real model inference."""
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image")

    start = time.time()
    await image.read()  # consume file
    elapsed = int((time.time() - start) * 1000) + random.randint(30, 80)

    detected = random.random() > 0.3
    cis = round(random.uniform(0.3, 0.95), 3) if detected else 0.0
    cis_cat = "LOW"
    if cis >= 0.75:
        cis_cat = "CRITICAL"
    elif cis >= 0.5:
        cis_cat = "HIGH"
    elif cis >= 0.25:
        cis_cat = "MEDIUM"

    vehicle_types = ["car", "bike", "truck", "auto", "bus"]
    violation_types = ["No Parking", "Expired Meter", "Double Parking", "Blocking Driveway"]

    return {
        "violation_detected": detected,
        "vehicle_type": random.choice(vehicle_types) if detected else None,
        "vehicle_number": f"KA{random.randint(10,99):02d}AB{random.randint(1000,9999):04d}" if detected else None,
        "violation_type": random.choice(violation_types) if detected else None,
        "confidence": round(random.uniform(0.75, 0.98), 2) if detected else 0.0,
        "cis_score": cis,
        "cis_category": cis_cat if detected else None,
        "bounding_boxes": [
            {"x": 50, "y": 80, "width": 200, "height": 120, "label": "vehicle", "confidence": 0.92}
        ] if detected else [],
        "processing_time_ms": elapsed,
        "image_url": None,
    }


@router.get("/history/")
async def detection_history():
    return []


@router.get("/status/")
async def model_status():
    return {"status": "ready", "version": "yolov8n-v1.2.0", "accuracy": 0.88}
