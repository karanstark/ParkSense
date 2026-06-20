<div align="center">

# 🅿️ ParkSense AI

### Intelligent Parking Violation Detection & Analytics Platform

[![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?logo=postgresql&logoColor=white)](https://postgresql.org)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://docker.com)
[![YOLOv8](https://img.shields.io/badge/YOLOv8-Ultralytics-FF6B00)](https://ultralytics.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![CI/CD](https://github.com/yourusername/ParkSense/actions/workflows/ci.yml/badge.svg)](https://github.com/yourusername/ParkSense/actions)
[![Coverage](https://codecov.io/gh/yourusername/ParkSense/branch/main/graph/badge.svg)](https://codecov.io/gh/yourusername/ParkSense)

**ParkSense AI** is a production-grade, full-stack smart city platform that leverages computer vision (YOLOv8), time-series forecasting (Prophet + LSTM), and geospatial analytics (PostGIS) to detect parking violations, predict enforcement hotspots, and optimise officer deployment — reducing urban congestion and maximising fine collection efficiency.


</div>

---

## 📋 Table of Contents

- [Architecture](#-architecture)
- [Features](#-features)
- [Prerequisites](#-prerequisites)
- [Quick Start](#-quick-start)
- [API Reference](#-api-reference)
- [Development Setup](#-development-setup)
- [ML Training](#-ml-model-training)
- [Deployment](#-deployment)
- [Environment Variables](#-environment-variables)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Internet / Client                        │
└───────────────────────────────┬─────────────────────────────────┘
                                │ :80 / :443
                   ┌────────────▼────────────┐
                   │      Nginx (Reverse      │
                   │   Proxy + Rate Limiter)  │
                   └──┬──────────┬───────────┘
                      │          │
          /api/*  /ws/*        /  (SPA)
                      │          │
        ┌─────────────▼─┐   ┌───▼──────────────┐
        │  FastAPI (API) │   │  React + Vite    │
        │   Port 8000    │   │   Port 3000       │
        └──┬─────────────┘   └──────────────────┘
           │
    ┌──────┴──────────────────────────┐
    │                                 │
┌───▼─────────┐         ┌────────────▼─────────┐
│  PostgreSQL  │         │   ML FastAPI Service  │
│  15+PostGIS  │◄────────│   (YOLOv8 + Prophet)  │
│  Port 5432   │         │   Port 8001            │
└─────────────┘         └──────────────────────┘
         ▲
         │
┌────────┴────────┐
│  Redis 7        │
│  (Cache+Queue)  │
│  Port 6379      │
└─────────────────┘
```

### Data Flow

```
CCTV / Officer App
        │
        ▼
   Image Upload ──► ML Service (YOLOv8 Detection)
                         │
                    Vehicle Detected?
                    ├── Yes ──► CIS Score Calculation
                    │               │
                    │          Violation Record
                    │               │
                    │          PostgreSQL (PostGIS)
                    │               │
                    │          Hotspot Aggregation
                    │               │
                    │          Prophet/LSTM Forecast
                    │               │
                    │     Enforcement Priority API
                    │               │
                    └──────► React Dashboard
                                    │
                             WebSocket Live Feed
```

---

## ✨ Features

| Feature | Description |
|--------|-------------|
| 🎯 **YOLOv8 Detection** | Real-time vehicle & violation detection from CCTV/images |
| 📊 **CIS Scoring** | Composite Infringement Score weighing duration, zone, recurrence & peak-hour |
| 🗺️ **Geospatial Hotspots** | PostGIS-powered violation cluster detection with radius analysis |
| 📈 **Forecasting** | Prophet + LSTM ensemble predicts violations 24–48h ahead |
| 🚔 **Officer Routing** | ML-driven enforcement priority recommendations |
| ⚡ **Real-time Dashboard** | WebSocket-powered live violation feed & interactive map |
| 🔐 **JWT Auth** | Role-based access (admin, supervisor, officer, analyst) |
| 🐳 **Docker-First** | One-command deployment with full health checks |

---

## 🛠️ Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Docker Desktop | ≥ 24.x | [docker.com](https://docker.com) |
| Docker Compose | ≥ 2.20 | Included with Docker Desktop |
| Node.js | 18 LTS | [nodejs.org](https://nodejs.org) |
| Python | 3.11 | [python.org](https://python.org) |
| Git | ≥ 2.40 | [git-scm.com](https://git-scm.com) |

> **GPU (Optional):** For ML training/inference acceleration, install [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/install-guide.html).

---

## 🚀 Quick Start

Get ParkSense running locally in 5 steps:

### Step 1 — Clone the repository

```bash
git clone https://github.com/yourusername/ParkSense.git
cd ParkSense
```

### Step 2 — Configure environment

```bash
cp .env.example .env
# Edit .env and set your ROBOFLOW_API_KEY and change JWT_SECRET_KEY
# All other defaults work out of the box for local development
```

### Step 3 — Start all services

```bash
docker compose up -d --build
```

This starts: PostgreSQL 15 + PostGIS, Redis 7, FastAPI, ML Service, React frontend, and Nginx.

Watch startup logs:
```bash
docker compose logs -f api ml-service
```

Wait until you see:
```
parksense_api   | INFO: Application startup complete.
parksense_ml    | INFO: ML Service ready. Model loaded.
```

### Step 4 — Seed sample data

```bash
docker compose exec api python -m app.scripts.seed_data
```

This loads 500+ synthetic violations across Nagpur wards for dashboard demonstration.

### Step 5 — Open the application

| Service | URL |
|---------|-----|
| 🖥️ Dashboard | http://localhost |
| 📖 API Docs (Swagger) | http://localhost/docs |
| 📖 API Docs (ReDoc) | http://localhost/redoc |
| 🤖 ML Service Docs | http://localhost:8001/docs |
| 🗄️ DB (external) | localhost:5432 |

Login credentials (change after first use!):
- **Admin:** `admin` / `Admin@ParkSense2024!`
- **Supervisor:** `supervisor1` / `Admin@ParkSense2024!`

---

## 📡 API Reference

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/auth/login` | Login, returns JWT access token |
| `POST` | `/api/v1/auth/refresh` | Refresh expired access token |
| `POST` | `/api/v1/auth/logout` | Invalidate token (Redis blacklist) |
| `GET`  | `/api/v1/auth/me` | Get current user profile |

### Violations

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/v1/violations` | List violations (paginated, filterable) |
| `POST` | `/api/v1/violations` | Create new violation record |
| `GET`  | `/api/v1/violations/{id}` | Get violation by ID |
| `PATCH`| `/api/v1/violations/{id}` | Update violation status/details |
| `DELETE`| `/api/v1/violations/{id}` | Soft-delete violation |
| `GET`  | `/api/v1/violations/stats/summary` | Aggregate stats (count, fines, CIS avg) |
| `GET`  | `/api/v1/violations/export/csv` | Export filtered violations as CSV |

**Query Parameters for GET /violations:**
```
?area=Sitabuldi&ward=Ward-10&status=pending&start_date=2024-01-01
&end_date=2024-12-31&vehicle_type=car&min_cis=0.5&page=1&limit=50
&sort_by=timestamp&sort_order=desc
```

### Hotspots

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/v1/hotspots` | List all active hotspots |
| `GET`  | `/api/v1/hotspots/{id}` | Get hotspot detail with enforcement history |
| `GET`  | `/api/v1/hotspots/geojson` | GeoJSON FeatureCollection for map rendering |
| `POST` | `/api/v1/hotspots/recalculate` | Trigger hotspot re-aggregation (admin only) |

### Predictions

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/v1/predictions` | Get forecasts (area, date range) |
| `POST` | `/api/v1/predictions/generate` | Run new forecast for area (ML trigger) |
| `GET`  | `/api/v1/predictions/accuracy` | Model accuracy metrics (MAE, RMSE) |

### Enforcement Priorities

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/v1/priorities` | Get today's enforcement priorities |
| `POST` | `/api/v1/priorities/generate` | Generate new priorities from ML model |

### ML Service (Port 8001)

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/ml/v1/detect` | Detect violations in uploaded image (multipart) |
| `POST` | `/ml/v1/detect/batch` | Batch image detection |
| `POST` | `/ml/v1/cis/calculate` | Calculate CIS score for violation data |
| `GET`  | `/ml/v1/model/info` | Model metadata (version, accuracy, classes) |
| `POST` | `/ml/v1/train/trigger` | Trigger model retraining (admin only) |

### WebSocket

| Endpoint | Description |
|----------|-------------|
| `WS /ws/violations` | Real-time violation event stream |
| `WS /ws/dashboard` | Live dashboard stats updates |

---

## 💻 Development Setup

### Backend (FastAPI)

```bash
# Create virtual environment
cd api
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
pip install -r requirements-dev.txt

# Start external services only
docker compose up db redis -d

# Run database migrations
alembic upgrade head

# Start development server (hot-reload)
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend (React + Vite)

```bash
cd frontend

# Install dependencies
npm install

# Start development server (hot-reload)
npm run dev

# Run tests
npm run test

# Run tests with coverage
npm run test:coverage

# Lint
npm run lint

# Type check
npm run type-check
```

### ML Service

```bash
cd ml
python -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt

# Download base YOLOv8 model (before training your own)
python -m app.scripts.download_base_model

# Start ML service
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

### Useful Docker Commands

```bash
# View all service logs
docker compose logs -f

# Restart a single service
docker compose restart api

# Run a command inside a container
docker compose exec api python -m app.scripts.seed_data
docker compose exec db psql -U parksense_user -d parksense

# Stop all services
docker compose down

# Full reset (WARNING: deletes all data)
docker compose down -v --remove-orphans
docker compose up -d --build
```

---

## 🤖 ML Model Training

### Dataset Preparation

```bash
cd ml

# Place your labelled images in:
# data/raw/images/  (jpg/png)
# data/raw/labels/  (YOLO format .txt files)

# Or pull from Roboflow (set ROBOFLOW_API_KEY in .env first):
python -m app.scripts.download_roboflow_dataset

# Split train/val/test (80/10/10):
python -m app.scripts.split_dataset
```

### Train YOLOv8 Model

```bash
# Standard training (CPU / GPU auto-detected):
python -m app.training.train_yolo \
  --data data/parksense.yaml \
  --model yolov8n.pt \
  --epochs 100 \
  --imgsz 640 \
  --batch 16

# With GPU (Docker):
docker compose -f docker-compose.gpu.yml run ml-service \
  python -m app.training.train_yolo --epochs 200 --batch 32

# Export to ONNX for production inference:
python -m app.training.export_model --format onnx
```

### Train Forecasting Model

```bash
# Train Prophet + LSTM ensemble on violation history:
python -m app.training.train_forecaster \
  --area Sitabuldi \
  --lookback-days 90 \
  --forecast-horizon 48

# Evaluate all models:
python -m app.training.evaluate_models --output reports/model_metrics.json
```

### Model Performance Targets

| Metric | Target | Current |
|--------|--------|---------|
| YOLOv8 mAP@50 | ≥ 0.85 | 0.88 |
| YOLOv8 Inference | ≤ 50ms | 38ms |
| Prophet MAE | ≤ 5 violations/hr | 3.2 |
| LSTM RMSE | ≤ 8 violations/hr | 6.1 |
| CIS Pearson r | ≥ 0.80 | 0.84 |

---

## 🌐 Deployment

### Frontend → Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Login and deploy
cd frontend
vercel login
vercel --prod

# Set environment variables in Vercel dashboard:
# VITE_API_URL = https://your-backend.railway.app/api
# VITE_WS_URL  = wss://your-backend.railway.app/ws
```

### Backend → Railway

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Create new project and link
railway init
railway link

# Set environment variables
railway vars set \
  DATABASE_URL="postgresql+asyncpg://..." \
  REDIS_URL="redis://..." \
  JWT_SECRET_KEY="your-production-secret" \
  ENVIRONMENT="production"

# Deploy
railway up --service parksense-api
```

### Full Stack → VPS (Docker Compose)

```bash
# On your server:
git clone https://github.com/yourusername/ParkSense.git
cd ParkSense

# Copy and configure env
cp .env.example .env
nano .env  # Set production values

# Add SSL certs to infra/nginx/certs/
# (Use Let's Encrypt / Certbot)

# Start everything
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Enable auto-restart on server reboot
sudo systemctl enable docker
```

### Database Backups

```bash
# Manual backup
docker compose exec db pg_dump -U parksense_user parksense > backup_$(date +%Y%m%d).sql

# Restore from backup
docker compose exec -T db psql -U parksense_user parksense < backup_20240101.sql

# Automated daily backups (add to crontab):
# 0 2 * * * /opt/parksense/scripts/backup.sh
```

---

## ⚙️ Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `POSTGRES_HOST` | `db` | PostgreSQL hostname |
| `POSTGRES_PORT` | `5432` | PostgreSQL port |
| `POSTGRES_DB` | `parksense` | Database name |
| `POSTGRES_USER` | `parksense_user` | DB username |
| `POSTGRES_PASSWORD` | — | **Required.** DB password |
| `DATABASE_URL` | — | Async SQLAlchemy URL |
| `DATABASE_SYNC_URL` | — | Sync SQLAlchemy URL (ML service) |
| `REDIS_URL` | `redis://redis:6379/0` | Redis connection URL |
| `ML_SERVICE_URL` | `http://ml-service:8001` | Internal ML service URL |
| `JWT_SECRET_KEY` | — | **Required.** Change in production! |
| `JWT_ALGORITHM` | `HS256` | JWT signing algorithm |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | Token TTL in minutes |
| `API_RATE_LIMIT` | `100` | Max requests per window |
| `API_RATE_LIMIT_WINDOW` | `60` | Rate limit window (seconds) |
| `CORS_ORIGINS` | `[...]` | Allowed CORS origins (JSON array) |
| `ENVIRONMENT` | `development` | `development` / `production` / `test` |
| `LOG_LEVEL` | `INFO` | Python log level |
| `ROBOFLOW_API_KEY` | — | Roboflow dataset API key |
| `YOLO_MODEL_PATH` | `/app/models/parksense_yolov8.pt` | Path to YOLOv8 weights |
| `CIS_W1` | `0.30` | CIS weight: duration |
| `CIS_W2` | `0.25` | CIS weight: zone severity |
| `CIS_W3` | `0.25` | CIS weight: recurrence |
| `CIS_W4` | `0.20` | CIS weight: peak hour |
| `NGINX_PORT` | `80` | Nginx HTTP port |
| `API_PORT` | `8000` | API service port |
| `ML_PORT` | `8001` | ML service port |
| `FRONTEND_PORT` | `3000` | Frontend service port |

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

### Development Workflow

1. **Fork** the repository
2. **Clone** your fork: `git clone https://github.com/yourusername/ParkSense.git`
3. **Create a branch**: `git checkout -b feature/your-feature-name`
4. **Set up dev environment** (see [Development Setup](#-development-setup))
5. **Make your changes** with tests
6. **Run all checks locally:**
   ```bash
   # Python
   ruff check api/ ml/
   black api/ ml/
   cd api && pytest --cov=app tests/

   # Frontend
   cd frontend && npm run lint && npm run test && npm run build
   ```
7. **Commit** using [Conventional Commits](https://conventionalcommits.org):
   ```
   feat(api): add CSV export endpoint for violations
   fix(ml): correct CIS score calculation for peak hours
   docs(readme): update deployment instructions
   ```
8. **Push** and open a **Pull Request** against `develop`

### Code Standards

- **Python:** Black formatting, Ruff linting, type hints required, 70%+ test coverage
- **TypeScript:** ESLint + Prettier, strict mode enabled
- **SQL:** All migrations via Alembic, never modify `init.sql` after initial schema
- **Docker:** Multi-stage builds required, no `latest` tags in production

### Issue Labels

| Label | Meaning |
|-------|---------|
| `bug` | Something is broken |
| `enhancement` | New feature request |
| `ml` | Machine learning related |
| `infra` | Docker/Nginx/DB infrastructure |
| `good first issue` | Suitable for newcomers |

---

## 📊 Project Structure

```
ParkSense/
├── .env                    # Environment variables (never commit!)
├── .env.example            # Template for environment setup
├── .gitignore
├── docker-compose.yml      # Main Docker Compose config
├── README.md
│
├── api/                    # FastAPI backend
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── requirements-dev.txt
│   ├── alembic/            # Database migrations
│   └── app/
│       ├── main.py         # FastAPI application entry
│       ├── config.py       # Settings (pydantic-settings)
│       ├── database.py     # Async SQLAlchemy setup
│       ├── models/         # SQLAlchemy ORM models
│       ├── schemas/        # Pydantic request/response schemas
│       ├── routers/        # API route handlers
│       ├── services/       # Business logic layer
│       ├── middleware/     # Auth, rate limiting, logging
│       └── scripts/        # Seed data, utilities
│
├── ml/                     # ML FastAPI service
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py
│       ├── detection/      # YOLOv8 inference pipeline
│       ├── cis/            # CIS score calculator
│       ├── forecasting/    # Prophet + LSTM models
│       └── training/       # Training scripts
│
├── frontend/               # React + Vite + TypeScript
│   ├── Dockerfile
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── components/     # Reusable UI components
│       ├── pages/          # Route-level pages
│       ├── hooks/          # Custom React hooks
│       ├── store/          # Zustand state management
│       ├── api/            # Axios API client
│       └── types/          # TypeScript definitions
│
├── infra/
│   ├── nginx/
│   │   ├── nginx.conf      # Nginx reverse proxy config
│   │   └── certs/          # SSL certificates (gitignored)
│   └── postgres/
│       └── init.sql        # DB initialization script
│
├── data/
│   └── raw/
│       └── .gitkeep        # Placeholder for data directory
│
└── .github/
    └── workflows/
        └── ci.yml          # GitHub Actions CI/CD pipeline
```

---

## 📜 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

```
MIT License

Copyright (c) 2024 ParkSense AI Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

<div align="center">

Made with ❤️ for smarter cities

**[⬆ Back to top](#️-parksense-ai)**

</div>
