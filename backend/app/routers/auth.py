from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.database import get_db
from app import models, schemas, auth

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/login", response_model=schemas.APIResponse)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    user = auth.authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    token = auth.create_access_token({"sub": user.email})
    return schemas.APIResponse(
        success=True,
        data={"access_token": token, "token_type": "bearer", "user": schemas.UserOut.from_orm(user)},
    )


@router.post("/register", response_model=schemas.APIResponse)
async def register(payload: schemas.UserCreate, db: Session = Depends(get_db)):
    if auth.get_user_by_email(db, payload.email):
        raise HTTPException(status_code=400, detail="Email already registered")
    user = models.User(
        email=payload.email,
        password_hash=auth.hash_password(payload.password),
        role=payload.role.value if hasattr(payload.role, 'value') else payload.role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return schemas.APIResponse(success=True, data=schemas.UserOut.from_orm(user))


@router.get("/me", response_model=schemas.APIResponse)
async def me(current_user: models.User = Depends(auth.require_user)):
    return schemas.APIResponse(success=True, data=schemas.UserOut.from_orm(current_user))
