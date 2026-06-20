"""
Detection Pipeline
==================
Currently runs as a high-quality mock that simulates YOLOv8 output.
Replace `_mock_inference` with the real Ultralytics `YOLO(model_path).predict(...)`
call once model weights are available.

Expected swap-in (real YOLOv8):
    from ultralytics import YOLO
    model = YOLO(settings.YOLO_MODEL_PATH)
    results = model(image_array, conf=0.5, imgsz=640, verbose=False)
    # parse results[0].boxes for bounding boxes + classes
"""
import time
import random
from pathlib import Path
from PIL import Image
import io

from app.cis.calculator import compute_cis

VEHICLE_TYPES = ["car", "bike", "truck", "auto", "bus"]
VIOLATION_TYPES = ["No Parking", "Expired Meter", "Double Parking", "Blocking Driveway", "Footpath Parking"]
ZONE_TYPES = ["no_parking", "bus_stop", "metered", "residential", "yellow_line"]


def run_detection(image_bytes: bytes) -> dict:
    """
    Run violation detection on raw image bytes.
    Returns a DetectionResult-compatible dict.
    """
    start = time.time()

    # Validate the image is parseable
    try:
        img = Image.open(io.BytesIO(image_bytes))
        width, height = img.size
    except Exception:
        width, height = 640, 480

    # ── Mock inference ──────────────────────────────────────
    # Real implementation: replace with YOLO model call here
    detected = random.random() > 0.25  # 75% chance of detection for demo

    elapsed_ms = int((time.time() - start) * 1000) + random.randint(20, 60)

    if not detected:
        return {
            "violation_detected": False,
            "vehicle_type": None,
            "vehicle_number": None,
            "violation_type": None,
            "confidence": 0.0,
            "cis_score": 0.0,
            "cis_category": None,
            "bounding_boxes": [],
            "processing_time_ms": elapsed_ms,
            "image_url": None,
            "model_version": "yolov8n-v1.2.0",
        }

    vehicle_type = random.choice(VEHICLE_TYPES)
    violation_type = random.choice(VIOLATION_TYPES)
    zone_type = random.choice(ZONE_TYPES)
    duration = random.randint(5, 150)
    hour = random.randint(7, 21)
    recurrence = random.randint(0, 4)
    confidence = round(random.uniform(0.72, 0.98), 2)

    cis_score, cis_category = compute_cis(
        duration_minutes=duration,
        zone_type=zone_type,
        recurrence_count=recurrence,
        hour_of_day=hour,
    )

    # Simulate bounding boxes relative to image dimensions
    bw, bh = int(width * 0.35), int(height * 0.30)
    bx = random.randint(0, max(0, width - bw))
    by = random.randint(0, max(0, height - bh))
    bounding_boxes = [
        {
            "x": bx,
            "y": by,
            "width": bw,
            "height": bh,
            "label": vehicle_type,
            "confidence": round(confidence - random.uniform(0, 0.05), 2),
        }
    ]

    state_codes = ["MH", "DL", "KA", "GJ", "TN", "RJ"]
    plate = f"{random.choice(state_codes)}{random.randint(10,49):02d}AB{random.randint(1000,9999):04d}"

    return {
        "violation_detected": True,
        "vehicle_type": vehicle_type,
        "vehicle_number": plate,
        "violation_type": violation_type,
        "confidence": confidence,
        "cis_score": cis_score,
        "cis_category": cis_category,
        "bounding_boxes": bounding_boxes,
        "processing_time_ms": elapsed_ms,
        "image_url": None,
        "model_version": "yolov8n-v1.2.0",
        "duration_minutes": duration,
        "zone_type": zone_type,
    }
