import io
import zipfile
import os
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse, FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app import models, schemas
from app.pdf_export import generate_work_order_pdf

router = APIRouter(prefix="/api/work-orders", tags=["work-orders"])


@router.get("", response_model=schemas.APIResponse)
async def list_work_orders(
    page: int = 1,
    page_size: int = 50,
    job_id: Optional[int] = None,
    db: Session = Depends(get_db),
):
    q = db.query(models.WorkOrder).join(models.Asset)
    if job_id:
        q = q.filter(models.Asset.job_id == job_id)
    q = q.order_by(models.WorkOrder.created_at.desc())

    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()

    return schemas.APIResponse(
        success=True,
        data={
            "items": [schemas.WorkOrderOut.from_orm(wo) for wo in items],
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": (total + page_size - 1) // page_size,
        },
    )


@router.get("/{wo_id}/download", response_model=None)
async def download_work_order(wo_id: int, db: Session = Depends(get_db)):
    wo = db.query(models.WorkOrder).filter(models.WorkOrder.id == wo_id).first()
    if not wo:
        raise HTTPException(status_code=404, detail="Work order not found")

    pdf_path = generate_work_order_pdf(db, wo)
    wo.pdf_path = pdf_path
    wo.is_exported = True
    db.commit()

    return FileResponse(pdf_path, media_type="application/pdf", filename=f"work_order_{wo_id}.pdf")


@router.post("/export", response_model=None)
async def bulk_export(
    payload: dict,
    db: Session = Depends(get_db),
):
    """Bulk export work orders for a job as a ZIP file."""
    job_id = payload.get("job_id")
    if not job_id:
        raise HTTPException(status_code=400, detail="job_id required")

    work_orders = (
        db.query(models.WorkOrder)
        .join(models.Asset)
        .filter(models.Asset.job_id == job_id)
        .all()
    )

    if not work_orders:
        raise HTTPException(status_code=404, detail="No work orders found for this job")

    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zf:
        for wo in work_orders:
            pdf_path = generate_work_order_pdf(db, wo)
            wo.pdf_path = pdf_path
            wo.is_exported = True
            with open(pdf_path, "rb") as f:
                zf.writestr(f"work_order_{wo.id}.pdf", f.read())

    db.commit()
    zip_buffer.seek(0)

    return StreamingResponse(
        zip_buffer,
        media_type="application/zip",
        headers={"Content-Disposition": f"attachment; filename=work_orders_job_{job_id}.zip"},
    )
