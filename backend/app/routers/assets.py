from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app import models, schemas

router = APIRouter(prefix="/api/assets", tags=["assets"])


@router.get("", response_model=schemas.APIResponse)
async def list_assets(
    page: int = 1,
    page_size: int = 50,
    asset_type: Optional[str] = None,
    compliance_status: Optional[str] = None,
    job_id: Optional[int] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    sort_dir: str = "desc",
    db: Session = Depends(get_db),
):
    q = db.query(models.Asset)
    if asset_type:
        q = q.filter(models.Asset.asset_type == asset_type)
    if compliance_status:
        q = q.filter(models.Asset.compliance_status == compliance_status)
    if job_id:
        q = q.filter(models.Asset.job_id == job_id)
    if search:
        q = q.filter(models.Asset.asset_type.like(f"%{search}%"))

    # Sorting
    sort_col = getattr(models.Asset, sort_by, models.Asset.created_at)
    if sort_dir == "desc":
        q = q.order_by(sort_col.desc())
    else:
        q = q.order_by(sort_col.asc())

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


@router.get("/{asset_id}", response_model=schemas.APIResponse)
async def get_asset(asset_id: int, db: Session = Depends(get_db)):
    asset = db.query(models.Asset).filter(models.Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")

    # Build RL trend: find assets at same location across jobs
    nearby = (
        db.query(models.Asset)
        .filter(
            models.Asset.asset_type == asset.asset_type,
            models.Asset.gps_lat.between(asset.gps_lat - 0.005, asset.gps_lat + 0.005),
            models.Asset.gps_lon.between(asset.gps_lon - 0.005, asset.gps_lon + 0.005),
        )
        .order_by(models.Asset.created_at.asc())
        .limit(20)
        .all()
    )

    trend = [
        schemas.AssetTrendPoint(
            job_id=a.job_id,
            date=a.created_at,
            rl_value=a.rl_value,
        )
        for a in nearby
        if a.created_at
    ]

    detail = schemas.AssetDetailOut(
        **schemas.AssetOut.from_orm(asset).model_dump(),
        trend=trend,
    )
    return schemas.APIResponse(success=True, data=detail)
