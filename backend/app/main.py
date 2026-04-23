from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from pathlib import Path
import time
import logging

from app.database import engine
from app import models
from app.config import settings
from app.routers import auth, jobs, assets, map, work_orders, dashboard, users

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("reflectai")

# Create all tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="ReflectAI API",
    description="AI-Powered Road Asset Retroreflectivity Assessment Platform — NHAI",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

# ── CORS ──────────────────────────────────────────────────────────────────────
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
]
if settings.EXTRA_CORS_ORIGINS:
    ALLOWED_ORIGINS.extend(settings.EXTRA_CORS_ORIGINS.split(","))

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

# ── Simple in-memory rate limiter ─────────────────────────────────────────────
_rate_store: dict = {}

@app.middleware("http")
async def rate_limit(request: Request, call_next):
    # Limit upload endpoint: 10 requests/minute per IP
    if request.url.path == "/api/jobs/upload":
        ip = request.client.host
        now = time.time()
        window = _rate_store.get(ip, [])
        window = [t for t in window if now - t < 60]
        if len(window) >= 10:
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={"success": False, "data": None, "error": "Rate limit exceeded. Max 10 uploads/minute."},
            )
        window.append(now)
        _rate_store[ip] = window
    return await call_next(request)

# ── Request logging ───────────────────────────────────────────────────────────
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start = time.time()
    response = await call_next(request)
    duration = round((time.time() - start) * 1000, 1)
    logger.info(f"{request.method} {request.url.path} → {response.status_code} ({duration}ms)")
    return response

# ── Static files ──────────────────────────────────────────────────────────────
Path(settings.ANNOTATED_DIR).mkdir(parents=True, exist_ok=True)
app.mount("/api/static/annotated", StaticFiles(directory=settings.ANNOTATED_DIR), name="annotated")

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(auth.router)
app.include_router(jobs.router)
app.include_router(assets.router)
app.include_router(map.router)
app.include_router(work_orders.router)
app.include_router(dashboard.router)
app.include_router(users.router)


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "service": "ReflectAI API",
        "version": "1.0.0",
        "standards": ["IRC:67-2012", "IRC:35-2015"],
    }
