"""
Background processing task — runs the AI pipeline for a submitted job.
"""
import random
import time
from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy.orm import Session

from app import models
from app.ai_pipeline import process_frame
from app.config import settings
from app.database import SessionLocal


# NH-44 corridor GPS waypoints (Chennai → Delhi, ~2300 km)
NH44_WAYPOINTS = [
    (13.0827, 80.2707),   # Chennai
    (14.4426, 79.9865),   # Nellore
    (15.8281, 78.0373),   # Kurnool
    (17.3850, 78.4867),   # Hyderabad
    (18.9949, 79.5941),   # Karimnagar
    (20.4625, 79.9777),   # Nagpur area
    (21.1458, 79.0882),   # Nagpur
    (23.2599, 77.4126),   # Bhopal
    (24.5854, 73.7125),   # Chittorgarh
    (26.9124, 75.7873),   # Jaipur
    (28.6139, 77.2090),   # Delhi
]


def interpolate_gps(waypoints, frame_index: int, total_frames: int):
    """Linearly interpolate GPS along the NH-44 corridor."""
    t = frame_index / max(total_frames - 1, 1)
    seg_count = len(waypoints) - 1
    seg_t = t * seg_count
    seg_idx = min(int(seg_t), seg_count - 1)
    local_t = seg_t - seg_idx
    lat1, lon1 = waypoints[seg_idx]
    lat2, lon2 = waypoints[seg_idx + 1]
    return lat1 + (lat2 - lat1) * local_t, lon1 + (lon2 - lon1) * local_t


def compute_predictive_alerts(db: Session, job_id: int):
    """
    For each asset location, look at historical RL values across jobs,
    fit a linear trend, and flag if projected RL < threshold within 90 days.
    """
    assets = db.query(models.Asset).filter(models.Asset.job_id == job_id).all()

    for asset in assets:
        # Find nearby assets (within ~500m) from previous jobs
        nearby = (
            db.query(models.Asset)
            .filter(
                models.Asset.id != asset.id,
                models.Asset.asset_type == asset.asset_type,
                models.Asset.gps_lat.between(asset.gps_lat - 0.005, asset.gps_lat + 0.005),
                models.Asset.gps_lon.between(asset.gps_lon - 0.005, asset.gps_lon + 0.005),
            )
            .order_by(models.Asset.created_at)
            .limit(10)
            .all()
        )

        if len(nearby) < 2:
            continue

        # Simple linear regression on (days_ago, rl_value)
        now = datetime.utcnow()
        xs = []
        ys = []
        for a in nearby:
            if a.created_at:
                days = (now - a.created_at.replace(tzinfo=None)).days
                xs.append(days)
                ys.append(a.rl_value)

        if len(xs) < 2:
            continue

        # Slope (negative = degrading)
        n = len(xs)
        mean_x = sum(xs) / n
        mean_y = sum(ys) / n
        num = sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, ys))
        den = sum((x - mean_x) ** 2 for x in xs)
        if den == 0:
            continue
        slope = num / den  # rl change per day (negative = degrading)

        # Project forward: current rl + slope * days_ahead = threshold
        current_rl = asset.rl_value
        threshold = asset.rl_threshold
        if slope >= 0 or current_rl <= threshold:
            continue  # Not degrading or already failed

        # days until rl hits threshold: (threshold - current_rl) / slope
        days_to_fail = (threshold - current_rl) / slope
        if 0 < days_to_fail <= 90:
            asset.has_predictive_alert = True
            asset.predicted_failure_date = now + timedelta(days=days_to_fail)

    db.commit()


def run_job_processing(job_id: int):
    """Main background task — processes a job through the full AI pipeline."""
    db: Session = SessionLocal()
    try:
        job = db.query(models.Job).filter(models.Job.id == job_id).first()
        if not job:
            return

        job.status = models.JobStatus.PROCESSING.value
        job.total_frames = random.randint(80, 200)
        db.commit()

        for frame_idx in range(job.total_frames):
            # Check for cancellation
            db.refresh(job)
            if job.status == models.JobStatus.CANCELLED.value:
                return

            gps_lat, gps_lon = interpolate_gps(NH44_WAYPOINTS, frame_idx, job.total_frames)

            try:
                asset_dicts = process_frame(
                    frame_index=frame_idx,
                    total_frames=job.total_frames,
                    gps_lat=gps_lat,
                    gps_lon=gps_lon,
                    annotated_dir=settings.ANNOTATED_DIR,
                    job_id=job_id,
                )
            except Exception:
                asset_dicts = []

            for ad in asset_dicts:
                asset = models.Asset(job_id=job_id, **ad)
                db.add(asset)

            job.processed_frames = frame_idx + 1
            db.commit()

            # Simulate processing time (remove in production)
            time.sleep(0.05)

        # Auto-generate work orders for FAIL assets
        fail_assets = (
            db.query(models.Asset)
            .filter(
                models.Asset.job_id == job_id,
                models.Asset.compliance_status == models.ComplianceStatus.FAIL.value,
            )
            .all()
        )
        for asset in fail_assets:
            if not asset.work_order:
                wo = models.WorkOrder(asset_id=asset.id)
                db.add(wo)

        # Compute predictive alerts
        compute_predictive_alerts(db, job_id)

        job.status = models.JobStatus.COMPLETED.value
        db.commit()

    except Exception as e:
        db = SessionLocal()
        job = db.query(models.Job).filter(models.Job.id == job_id).first()
        if job:
            job.status = models.JobStatus.FAILED.value
            job.error_message = str(e)
            db.commit()
    finally:
        db.close()
