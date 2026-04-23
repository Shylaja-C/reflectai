from sqlalchemy import (
    Column, Integer, String, Float, DateTime, ForeignKey,
    Boolean, Text, Enum as SAEnum
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base


class JobStatus(str, enum.Enum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class ComplianceStatus(str, enum.Enum):
    PASS = "PASS"
    WARNING = "WARNING"
    FAIL = "FAIL"


class AssetType(str, enum.Enum):
    TRAFFIC_SIGN_GANTRY = "traffic_sign_gantry"
    TRAFFIC_SIGN_SHOULDER = "traffic_sign_shoulder"
    LANE_LINE = "lane_line"
    ARROW_MARKING = "arrow_marking"
    ZEBRA_CROSSING = "zebra_crossing"
    ROAD_STUD = "road_stud"
    DELINEATOR = "delineator"


class UserRole(str, enum.Enum):
    ADMIN = "admin"
    VIEWER = "viewer"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, default=UserRole.VIEWER.value, nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    is_active = Column(Boolean, default=True)


class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    highway_name = Column(String, nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, onupdate=func.now())
    status = Column(String, default=JobStatus.PENDING.value, nullable=False)
    total_frames = Column(Integer, default=0)
    processed_frames = Column(Integer, default=0)
    file_paths = Column(Text)  # JSON list of uploaded file paths
    gps_csv_path = Column(String, nullable=True)
    error_message = Column(Text, nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    assets = relationship("Asset", back_populates="job", cascade="all, delete-orphan")
    user = relationship("User")


class Asset(Base):
    __tablename__ = "assets"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.id"), nullable=False)
    asset_type = Column(String, nullable=False)
    rl_value = Column(Float, nullable=False)          # mcd/lx/m²
    rl_threshold = Column(Float, nullable=False)       # IRC threshold
    compliance_status = Column(String, nullable=False)
    confidence_score = Column(Float, nullable=False)
    gps_lat = Column(Float, nullable=False)
    gps_lon = Column(Float, nullable=False)
    frame_timestamp = Column(DateTime, nullable=True)
    weather_condition = Column(String, nullable=True)  # day/night/fog/rain
    annotated_image_path = Column(String, nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    # Predictive alert fields
    predicted_failure_date = Column(DateTime, nullable=True)
    has_predictive_alert = Column(Boolean, default=False)

    job = relationship("Job", back_populates="assets")
    work_order = relationship("WorkOrder", back_populates="asset", uselist=False)


class WorkOrder(Base):
    __tablename__ = "work_orders"

    id = Column(Integer, primary_key=True, index=True)
    asset_id = Column(Integer, ForeignKey("assets.id"), nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    pdf_path = Column(String, nullable=True)
    is_exported = Column(Boolean, default=False)

    asset = relationship("Asset", back_populates="work_order")
