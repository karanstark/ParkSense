from fastapi import APIRouter, UploadFile, File, HTTPException
from app.detection.detector import run_detection

router = APIRouter()


@router.post("/", summary="Detect parking violations in an uploaded image")
async def detect_violation(image: UploadFile = File(...)):
    if not image.content_type or not image.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image (jpg/png/webp)")

    image_bytes = await image.read()
    if len(image_bytes) > 50 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image exceeds 50 MB limit")

    result = run_detection(image_bytes)
    return result


@router.post("/batch", summary="Detect violations in multiple images")
async def detect_batch(images: list[UploadFile] = File(...)):
    if len(images) > 10:
        raise HTTPException(status_code=400, detail="Maximum 10 images per batch")

    results = []
    for img in images:
        if not img.content_type or not img.content_type.startswith("image/"):
            continue
        image_bytes = await img.read()
        results.append(run_detection(image_bytes))
    return results


@router.get("/status", summary="Model health and version info")
async def model_status():
    return {
        "status": "ready",
        "model": "yolov8n-v1.2.0",
        "accuracy_map50": 0.88,
        "inference_ms_avg": 38,
        "note": "Running in mock mode — swap detector.py for real YOLOv8 inference",
    }
