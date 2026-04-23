import json
import os
import shutil
from pathlib import Path
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app import models, schemas, auth
from app.config import settings
from app.processing import run_job_processing
from app.pdf_export import generate_job_report_pdf

router = APIRouter(prefix="/api/jobs", tags=["jobs"])


ALLOWED_MIME = {"video/mp4", "image/jpeg", "image/png"}
ALLOWED_EXT  = {".mp4", ".jpg", ".jpeg", ".png"}
MAX_SIZE_BYTES = 500 * 1024 * 1024  # 500 MB


@router.post("/upload", response_model=schemas.APIResponse)
async def upload_job(
    background_tasks: BackgroundTasks,
    name: str = Form(...),
    highway_name: str = Form(...),
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: Optional[models.User] = Depends(auth.get_current_user),
):
    # ── Input validation ──────────────────────────────────────────────────
    name = name.strip()
    highway_name = highway_name.strip()
    if not name or len(name) > 120:
        raise HTTPException(status_code=422, detail="Job name must be 1–120 characters")
    if not highway_name or len(highway_name) > 60:
        raise HTTPException(status_code=422, detail="Highway name must be 1–60 characters")
    if not files:
        raise HTTPException(status_code=422, detail="At least one file required")
    if len(files) > 50:
        raise HTTPException(status_code=422, detail="Maximum 50 files per job")

    for f in files:
        ext = Path(f.filename).suffix.lower()
        if ext not in ALLOWED_EXT:
            raise HTTPException(status_code=422, detail=f"File type '{ext}' not allowed. Use: {', '.join(ALLOWED_EXT)}")
        if f.content_type not in ALLOWED_MIME:
            raise HTTPException(status_code=422, detail=f"MIME type '{f.content_type}' not allowed")
    job = models.Job(
        name=name,
        highway_name=highway_name,
        user_id=current_user.id if current_user else None,
        status=models.JobStatus.PENDING.value,
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    # Save uploaded files
    job_dir = Path(settings.UPLOAD_DIR) / f"job_{job.id}"
    job_dir.mkdir(parents=True, exist_ok=True)
    saved_paths = []
    for f in files:
        dest = job_dir / f.filename
        with open(dest, "wb") as out:
            shutil.copyfileobj(f.file, out)
        saved_paths.append(str(dest))

    job.file_paths = json.dumps(saved_paths)
    db.commit()

    # Start background processing
    background_tasks.add_task(run_job_processing, job.id)

    return schemas.APIResponse(success=True, data=schemas.JobOut.from_orm(job))


@router.get("", response_model=schemas.APIResponse)
async def list_jobs(
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
):
    jobs = db.query(models.Job).order_by(models.Job.created_at.desc()).offset(skip).limit(limit).all()
    total = db.query(models.Job).count()
    return schemas.APIResponse(
        success=True,
        data={"items": [schemas.JobOut.from_orm(j) for j in jobs], "total": total},
    )


@router.get("/{job_id}/status", response_model=schemas.APIResponse)
async def job_status(job_id: int, db: Session = Depends(get_db)):
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    progress = (job.processed_frames / job.total_frames * 100) if job.total_frames > 0 else 0

    # Latest annotated frame
    ann_dir = Path(settings.ANNOTATED_DIR)
    latest_frame = None
    frames = sorted(ann_dir.glob(f"job_{job_id}_frame_*.jpg"))
    if frames:
        latest_frame = f"/api/static/annotated/{frames[-1].name}"

    # Asset counts
    from sqlalchemy import func
    counts = (
        db.query(models.Asset.compliance_status, func.count(models.Asset.id))
        .filter(models.Asset.job_id == job_id)
        .group_by(models.Asset.compliance_status)
        .all()
    )
    asset_counts = {"PASS": 0, "WARNING": 0, "FAIL": 0, "total": 0}
    for status_val, cnt in counts:
        # status_val is a plain string now
        asset_counts[status_val] = cnt
        asset_counts["total"] += cnt

    return schemas.APIResponse(
        success=True,
        data={
            "id": job.id,
            "status": job.status,
            "total_frames": job.total_frames,
            "processed_frames": job.processed_frames,
            "progress_pct": round(progress, 1),
            "latest_annotated_frame": latest_frame,
            "asset_counts": asset_counts,
        },
    )


@router.post("/{job_id}/cancel", response_model=schemas.APIResponse)
async def cancel_job(job_id: int, db: Session = Depends(get_db)):
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.status not in (models.JobStatus.PENDING.value, models.JobStatus.PROCESSING.value):
        raise HTTPException(status_code=400, detail="Job cannot be cancelled in current state")
    job.status = models.JobStatus.CANCELLED.value
    db.commit()
    return schemas.APIResponse(success=True, data={"message": "Job cancelled"})


@router.get("/{job_id}/assets", response_model=schemas.APIResponse)
async def job_assets(
    job_id: int,
    page: int = 1,
    page_size: int = 50,
    asset_type: Optional[str] = None,
    compliance_status: Optional[str] = None,
    db: Session = Depends(get_db),
):
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    q = db.query(models.Asset).filter(models.Asset.job_id == job_id)
    if asset_type:
        q = q.filter(models.Asset.asset_type == asset_type)
    if compliance_status:
        q = q.filter(models.Asset.compliance_status == compliance_status)

    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return schemas.APIResponse(
        success=True,
        data=schemas.PaginatedAssets(
            items=[schemas.AssetOut.from_orm(a) for a in items],
            total=total,
            page=page,
            page_size=page_size,
            total_pages=(total + page_size - 1) // page_size,
        ),
    )


@router.get("/{job_id}/report", response_model=None)
async def download_report(job_id: int, db: Session = Depends(get_db)):
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    pdf_path = generate_job_report_pdf(db, job)
    return FileResponse(pdf_path, media_type="application/pdf", filename=f"report_job_{job_id}.pdf")


@router.get("/{job_id}/report.json", response_model=schemas.APIResponse)
async def report_json(job_id: int, db: Session = Depends(get_db)):
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    assets = db.query(models.Asset).filter(models.Asset.job_id == job_id).all()
    return schemas.APIResponse(
        success=True,
        data={
            "job": schemas.JobOut.from_orm(job),
            "assets": [schemas.AssetOut.from_orm(a) for a in assets],
        },
    )
