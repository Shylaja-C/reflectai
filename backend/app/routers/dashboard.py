from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app import models, schemas

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=schemas.APIResponse)
async def dashboard_stats(db: Session = Depends(get_db)):
    total_assets = db.query(func.count(models.Asset.id)).scalar() or 0

    counts = (
        db.query(models.Asset.compliance_status, func.count(models.Asset.id))
        .group_by(models.Asset.compliance_status)
        .all()
    )
    status_map = {s: c for s, c in counts}
    pass_count = status_map.get("PASS", 0)
    warning_count = status_map.get("WARNING", 0)
    fail_count = status_map.get("FAIL", 0)

    avg_rl = db.query(func.avg(models.Asset.rl_value)).scalar() or 0.0
    compliance_pct = (pass_count / total_assets * 100) if total_assets > 0 else 0.0

    active_jobs = (
        db.query(func.count(models.Job.id))
        .filter(models.Job.status.in_([models.JobStatus.PENDING.value, models.JobStatus.PROCESSING.value]))
        .scalar()
        or 0
    )

    predictive_alerts = (
        db.query(func.count(models.Asset.id))
        .filter(models.Asset.has_predictive_alert == True)
        .scalar()
        or 0
    )

    return schemas.APIResponse(
        success=True,
        data=schemas.DashboardStats(
            total_assets=total_assets,
            pass_count=pass_count,
            warning_count=warning_count,
            fail_count=fail_count,
            compliance_pct=round(compliance_pct, 1),
            avg_rl_value=round(float(avg_rl), 1),
            active_jobs=active_jobs,
            predictive_alerts=predictive_alerts,
        ),
    )
