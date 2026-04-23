from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas, auth

router = APIRouter(prefix="/api/users", tags=["users"])


@router.get("", response_model=schemas.APIResponse)
async def list_users(
    db: Session = Depends(get_db),
    _: models.User = Depends(auth.require_admin),
):
    users = db.query(models.User).all()
    return schemas.APIResponse(
        success=True,
        data=[schemas.UserOut.from_orm(u) for u in users],
    )


@router.patch("/{user_id}", response_model=schemas.APIResponse)
async def update_user(
    user_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    _: models.User = Depends(auth.require_admin),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if "role" in payload:
        user.role = payload["role"]
    if "is_active" in payload:
        user.is_active = payload["is_active"]
    db.commit()
    db.refresh(user)
    return schemas.APIResponse(success=True, data=schemas.UserOut.from_orm(user))


@router.delete("/{user_id}", response_model=schemas.APIResponse)
async def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    _: models.User = Depends(auth.require_admin),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(user)
    db.commit()
    return schemas.APIResponse(success=True, data={"message": "User deleted"})
