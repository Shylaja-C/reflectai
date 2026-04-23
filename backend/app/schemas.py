from pydantic import BaseModel, EmailStr
from typing import Optional, List, Any
from datetime import datetime
from app.models import JobStatus, ComplianceStatus, AssetType, UserRole


# ── Generic response wrapper ──────────────────────────────────────────────────
class APIResponse(BaseModel):
    success: bool
    data: Any = None
    error: Optional[str] = None


# ── Auth ──────────────────────────────────────────────────────────────────────
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    role: UserRole = UserRole.VIEWER


class UserOut(BaseModel):
    id: int
    email: str
    role: UserRole
    created_at: datetime
    is_active: bool

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    email: Optional[str] = None


# ── Jobs ──────────────────────────────────────────────────────────────────────
class JobCreate(BaseModel):
    name: str
    highway_name: str


class JobOut(BaseModel):
    id: int
    name: str
    highway_name: str
    created_at: datetime
    status: JobStatus
    total_frames: int
    processed_frames: int
    error_message: Optional[str] = None

    class Config:
        from_attributes = True


class JobStatusOut(BaseModel):
    id: int
    status: JobStatus
    total_frames: int
    processed_frames: int
    progress_pct: float
    latest_annotated_frame: Optional[str] = None
    asset_counts: dict

    class Config:
        from_attributes = True


# ── Assets ────────────────────────────────────────────────────────────────────
class AssetOut(BaseModel):
    id: int
    job_id: int
    asset_type: AssetType
    rl_value: float
    rl_threshold: float
    compliance_status: ComplianceStatus
    confidence_score: float
    gps_lat: float
    gps_lon: float
    frame_timestamp: Optional[datetime] = None
    weather_condition: Optional[str] = None
    annotated_image_path: Optional[str] = None
    created_at: datetime
    predicted_failure_date: Optional[datetime] = None
    has_predictive_alert: bool

    class Config:
        from_attributes = True


class AssetMapOut(BaseModel):
    id: int
    job_id: int
    asset_type: AssetType
    rl_value: float
    rl_threshold: float
    compliance_status: ComplianceStatus
    gps_lat: float
    gps_lon: float
    annotated_image_path: Optional[str] = None
    has_predictive_alert: bool
    frame_timestamp: Optional[datetime] = None
    weather_condition: Optional[str] = None

    class Config:
        from_attributes = True


class AssetTrendPoint(BaseModel):
    job_id: int
    date: datetime
    rl_value: float


class AssetDetailOut(AssetOut):
    trend: List[AssetTrendPoint] = []


# ── Work Orders ───────────────────────────────────────────────────────────────
class WorkOrderOut(BaseModel):
    id: int
    asset_id: int
    created_at: datetime
    pdf_path: Optional[str] = None
    is_exported: bool
    asset: Optional[AssetOut] = None

    class Config:
        from_attributes = True


# ── Dashboard ─────────────────────────────────────────────────────────────────
class DashboardStats(BaseModel):
    total_assets: int
    pass_count: int
    warning_count: int
    fail_count: int
    compliance_pct: float
    avg_rl_value: float
    active_jobs: int
    predictive_alerts: int


# ── Pagination ────────────────────────────────────────────────────────────────
class PaginatedAssets(BaseModel):
    items: List[AssetOut]
    total: int
    page: int
    page_size: int
    total_pages: int
