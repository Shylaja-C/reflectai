from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from datetime import datetime

from app.database import get_db
from app import models, schemas

router = APIRouter(prefix="/api/map", tags=["map"])


@router.get("/assets", response_model=schemas.APIResponse)
async def map_assets(
    min_lat: Optional[float] = None,
    max_lat: Optional[float] = None,
    min_lon: Optional[float] = None,
    max_lon: Optional[float] = None,
    asset_type: Optional[str] = None,
    compliance_status: Optional[str] = None,
    job_id: Optional[int] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    limit: int = Query(default=2000, le=5000),
    db: Session = Depends(get_db),
):
    q = db.query(models.Asset)

    # Bounding box filter
    if min_lat is not None:
        q = q.filter(models.Asset.gps_lat >= min_lat)
    if max_lat is not None:
        q = q.filter(models.Asset.gps_lat <= max_lat)
    if min_lon is not None:
        q = q.filter(models.Asset.gps_lon >= min_lon)
    if max_lon is not None:
        q = q.filter(models.Asset.gps_lon <= max_lon)

    if asset_type:
        q = q.filter(models.Asset.asset_type == asset_type)
    if compliance_status:
        q = q.filter(models.Asset.compliance_status == compliance_status)
    if job_id:
        q = q.filter(models.Asset.job_id == job_id)
    if date_from:
        q = q.filter(models.Asset.created_at >= datetime.fromisoformat(date_from))
    if date_to:
        q = q.filter(models.Asset.created_at <= datetime.fromisoformat(date_to))

    assets = q.limit(limit).all()
    return schemas.APIResponse(
        success=True,
        data=[schemas.AssetMapOut.from_orm(a) for a in assets],
    )
