# 🛣️ ReflectAI — AI-Powered Retroreflectivity Assessment Platform

ReflectAI automates the measurement of retroreflectivity for road signs, pavement markings, and road studs from vehicle-mounted or drone camera footage. It replaces slow handheld measurement devices currently used by NHAI on Indian national highways.

---

## Tech Stack

| Layer     | Technology                                      |
|-----------|-------------------------------------------------|
| Frontend  | React 18 + Vite + Tailwind CSS + Leaflet.js     |
| Backend   | Python FastAPI + SQLAlchemy                     |
| AI/ML     | YOLOv8 (detection) + CNN (RL estimation) — mock |
| Database  | PostgreSQL (PostGIS-ready)                      |
| Maps      | React-Leaflet with heatmap overlay              |
| Auth      | JWT (python-jose + passlib bcrypt)              |
| PDF       | ReportLab                                       |

---

## Project Structure

```
reflectai/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app, CORS, router registration
│   │   ├── config.py        # Settings (env vars)
│   │   ├── database.py      # SQLAlchemy engine + session
│   │   ├── models.py        # ORM models (Job, Asset, WorkOrder, User)
│   │   ├── schemas.py       # Pydantic request/response schemas
│   │   ├── auth.py          # JWT auth helpers
│   │   ├── ai_pipeline.py   # Mock AI inference (YOLOv8 + CNN stubs)
│   │   ├── processing.py    # Background job processing task
│   │   ├── pdf_export.py    # ReportLab PDF generation
│   │   ├── seed.py          # DB seeder (200 NH-44 assets)
│   │   └── routers/
│   │       ├── auth.py
│   │       ├── jobs.py
│   │       ├── assets.py
│   │       ├── map.py
│   │       ├── work_orders.py
│   │       ├── dashboard.py
│   │       └── users.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── alembic.ini
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── api.js           # Axios client + all API calls
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── components/
│   │   │   ├── Layout.jsx
│   │   │   ├── StatusBadge.jsx
│   │   │   ├── JobStatusBadge.jsx
│   │   │   ├── Skeleton.jsx
│   │   │   └── StatsBar.jsx
│   │   └── pages/
│   │       ├── MapView.jsx       # / — Leaflet heatmap
│   │       ├── UploadPage.jsx    # /upload
│   │       ├── JobsPage.jsx      # /jobs
│   │       ├── JobDetailPage.jsx # /jobs/:id — live dashboard
│   │       ├── AssetsPage.jsx    # /assets
│   │       ├── AssetDetailPage.jsx # /assets/:id + trend chart
│   │       ├── WorkOrdersPage.jsx  # /work-orders
│   │       ├── SettingsPage.jsx    # /settings
│   │       └── LoginPage.jsx
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## Quick Start (Local Development)

### Prerequisites
- Python 3.11+
- Node.js 20+
- PostgreSQL 15+ (or Docker)

### 1. Start PostgreSQL

**With Docker (recommended):**
```bash
docker compose up db -d
```

**Or install locally and create the database:**
```sql
CREATE USER reflectai WITH PASSWORD 'reflectai';
CREATE DATABASE reflectai OWNER reflectai;
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy env file
cp .env.example .env
# Edit .env if your DB credentials differ

# Create tables and seed 200 demo assets
python -m app.seed

# Start the API server
uvicorn app.main:app --reload --port 8000
```

API docs available at: http://localhost:8000/docs

### 3. Frontend Setup

```bash
cd frontend

npm install
npm run dev
```

App available at: http://localhost:5173

### 4. Login

| Role   | Email                    | Password   |
|--------|--------------------------|------------|
| Admin  | admin@reflectai.in       | admin123   |
| Viewer | viewer@reflectai.in      | viewer123  |

---

## Full Docker Compose

```bash
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

---

## API Reference

| Method | Endpoint                          | Description                              |
|--------|-----------------------------------|------------------------------------------|
| POST   | /api/auth/login                   | JWT login                                |
| POST   | /api/auth/register                | Register user                            |
| POST   | /api/jobs/upload                  | Upload files, create job, start pipeline |
| GET    | /api/jobs                         | List all jobs                            |
| GET    | /api/jobs/{id}/status             | Poll job progress (use every 2s)         |
| POST   | /api/jobs/{id}/cancel             | Cancel running job                       |
| GET    | /api/jobs/{id}/assets             | Paginated asset list for a job           |
| GET    | /api/jobs/{id}/report             | Download full PDF report                 |
| GET    | /api/jobs/{id}/report.json        | Structured JSON for 3rd-party integration|
| GET    | /api/assets                       | All assets with filters + pagination     |
| GET    | /api/assets/{id}                  | Single asset + RL trend data             |
| GET    | /api/map/assets                   | Assets with GPS for map (bbox filter)    |
| GET    | /api/work-orders                  | List work orders                         |
| GET    | /api/work-orders/{id}/download    | Download single work order PDF           |
| POST   | /api/work-orders/export           | Bulk ZIP export for a job                |
| GET    | /api/dashboard/stats              | Summary counts for dashboard             |
| GET    | /api/users                        | List users (admin only)                  |

All responses follow: `{ success: bool, data: any, error: string | null }`

---

## Plugging in Real AI Models

The mock inference is in `backend/app/ai_pipeline.py`. Replace these three functions:

### 1. YOLOv8 Object Detection

```python
# In detect_assets_yolov8()
# TODO: Replace mock with:
from ultralytics import YOLO
model = YOLO('weights/reflectai_yolov8.pt')

def detect_assets_yolov8(frame: np.ndarray) -> List[Dict]:
    results = model(frame)
    detections = []
    for box in results[0].boxes:
        detections.append({
            "asset_type": CLASS_MAP[int(box.cls)],   # map class idx → AssetType
            "bbox": tuple(box.xyxy[0].int().tolist()),
            "detection_confidence": float(box.conf),
        })
    return detections
```

### 2. CNN Retroreflectivity Estimator

```python
# In estimate_rl_cnn()
# TODO: Replace mock with:
import torch
rl_model = torch.load('weights/rl_estimator.pt')
rl_model.eval()

def estimate_rl_cnn(crop: np.ndarray, asset_type: AssetType, weather: str):
    tensor = preprocess_crop(crop)          # normalise, resize to model input
    with torch.no_grad():
        rl_value, confidence = rl_model(tensor)
    return float(rl_value), float(confidence)
```

### 3. Weather Classifier

```python
# In classify_weather()
# TODO: Replace mock with:
weather_model = torch.load('weights/weather_classifier.pt')

def classify_weather(frame: np.ndarray) -> str:
    tensor = preprocess_frame_for_weather(frame)
    with torch.no_grad():
        logits = weather_model(tensor)
    return WEATHER_CLASSES[logits.argmax().item()]
```

### Training Data Notes
- YOLOv8: annotate road asset images with bounding boxes using Roboflow or CVAT
- CNN RL estimator: collect paired (image crop, handheld RL reading) data from NHAI surveys
- Weather classifier: use existing weather image datasets (DAWN, ACDC)

---

## IRC Compliance Thresholds

| Asset Type              | IRC Standard | Min RL (mcd/lx/m²) |
|-------------------------|--------------|---------------------|
| Traffic Sign (Gantry)   | IRC 67       | 70                  |
| Traffic Sign (Shoulder) | IRC 67       | 50                  |
| Lane Line               | IRC 35       | 100                 |
| Arrow Marking           | IRC 35       | 100                 |
| Zebra Crossing          | IRC 35       | 150                 |
| Road Stud               | IRC 35       | 300                 |
| Delineator              | IRC 35       | 200                 |

Compliance labels:
- **PASS** — RL ≥ threshold
- **WARNING** — RL within 20% below threshold
- **FAIL** — RL more than 20% below threshold

---

## Features

- **Video/Image Upload** — drag-and-drop, batch upload, progress bar
- **AI Pipeline** — weather detection → CLAHE pre-processing → YOLOv8 detection → CNN RL estimation → IRC compliance check
- **Live Dashboard** — real-time job progress polling every 2s, live annotated frame preview
- **Geospatial Heatmap** — Leaflet map with colour-coded markers (green/amber/red), heatmap toggle, filter panel
- **Asset Detail** — RL trend chart across multiple scans, predictive failure date
- **Work Orders** — auto-generated for FAIL assets, PDF download, bulk ZIP export
- **Degradation Prediction** — linear regression on historical RL values, 90-day alert
- **Report Export** — full PDF inspection report per job
- **Dark Mode** — respects `prefers-color-scheme`, toggle in settings
- **Responsive** — works down to 375px (mobile field use)
- **JWT Auth** — admin/viewer roles, user management
