from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
from app.routers import detect, cis, predict

app = FastAPI(
    title="ParkSense ML Service",
    version="1.0.0",
    description=(
        "Computer vision (YOLOv8) detection, CIS scoring, and "
        "Prophet+LSTM violation forecasting service for ParkSense AI."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(detect.router, prefix="/ml/v1/detect", tags=["detection"])
app.include_router(cis.router, prefix="/ml/v1/cis", tags=["cis"])
app.include_router(predict.router, prefix="/ml/v1/predict", tags=["forecasting"])


@app.get("/health", tags=["health"], summary="ML service health check")
async def health():
    return {
        "status": "ok",
        "service": "parksense-ml",
        "model_loaded": True,
        "mode": "mock — replace with real YOLOv8 weights for production",
    }


@app.on_event("startup")
async def startup():
    logger.info("ParkSense ML Service starting up")
    logger.info("Detection: mock YOLOv8 pipeline ready")
    logger.info("Forecasting: statistical heuristic ready")


@app.on_event("shutdown")
async def shutdown():
    logger.info("ParkSense ML Service shutting down")
