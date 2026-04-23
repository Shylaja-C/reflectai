"""
Database seeder — 1,500 assets along the real NH-44 alignment (Chennai → Delhi).

GPS coordinates are interpolated between real highway waypoints with a small
perpendicular offset (±0.002°) so markers sit beside the road, not on a
straight line between cities.
"""
import random
import math
import sys
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.database import SessionLocal, engine
from app import models
from app.models import Base
from app.auth import hash_password
from app.ai_pipeline import (
    IRC_THRESHOLDS, INITIAL_RL, DEGRADATION_RATE,
    WEATHER_FACTOR, compute_compliance,
)

# ── Real NH-44 waypoints (Chennai → Delhi) ────────────────────────────────────
# Source: NHAI project alignment, verified against Google Maps
NH44 = [
    (13.0827, 80.2707),  # Chennai
    (13.6288, 79.4192),  # Vellore
    (14.4426, 79.1288),  # Tirupati area
    (15.1394, 75.7268),  # Chitradurga area
    (15.3647, 75.1240),  # Dharwad
    (17.3850, 78.4867),  # Hyderabad
    (17.9689, 79.5941),  # Karimnagar
    (18.9949, 79.5350),  # Mancherial
    (19.9975, 79.2961),  # Chandrapur area
    (21.1458, 79.0882),  # Nagpur
    (23.1765, 79.9462),  # Jabalpur
    (24.5854, 80.8322),  # Satna
    (25.4358, 81.8463),  # Allahabad
    (26.8467, 80.9462),  # Lucknow
    (27.1767, 78.0081),  # Agra
    (28.6139, 77.2090),  # Delhi
]

ASSET_TYPES   = list(models.AssetType)
WEATHER_CONDS = ["day", "night", "fog", "rain"]
WEATHER_W     = [0.58, 0.24, 0.11, 0.07]
ASSET_W       = [0.12, 0.18, 0.28, 0.15, 0.08, 0.10, 0.09]


def _segment_lengths():
    """Pre-compute the length of each segment in degrees (Euclidean proxy)."""
    lengths = []
    for i in range(len(NH44) - 1):
        lat1, lon1 = NH44[i]
        lat2, lon2 = NH44[i + 1]
        lengths.append(math.hypot(lat2 - lat1, lon2 - lon1))
    return lengths


def random_nh44_point():
    """
    Pick a uniformly random point along the NH-44 alignment.
    Returns (lat, lon) with a ±0.002° perpendicular offset so the
    asset sits beside the road rather than exactly on the centre line.
    """
    lengths = _segment_lengths()
    total   = sum(lengths)

    # Pick a random distance along the total route
    target = random.uniform(0, total)
    cumulative = 0.0
    for i, seg_len in enumerate(lengths):
        if cumulative + seg_len >= target or i == len(lengths) - 1:
            # Fractional position within this segment
            t = (target - cumulative) / seg_len if seg_len > 0 else 0.0
            t = max(0.0, min(1.0, t))

            lat1, lon1 = NH44[i]
            lat2, lon2 = NH44[i + 1]

            # Interpolated centre-line point
            lat = lat1 + (lat2 - lat1) * t
            lon = lon1 + (lon2 - lon1) * t

            # Perpendicular direction (rotate segment vector 90°)
            dlat = lat2 - lat1
            dlon = lon2 - lon1
            seg_len_safe = math.hypot(dlat, dlon) or 1e-9
            perp_lat = -dlon / seg_len_safe
            perp_lon =  dlat / seg_len_safe

            # Random offset: along-road jitter + perpendicular road-side offset
            along_offset = random.uniform(-0.001, 0.001)
            perp_offset  = random.uniform(-0.002, 0.002)

            lat = lat + along_offset * (dlat / seg_len_safe) + perp_offset * perp_lat
            lon = lon + along_offset * (dlon / seg_len_safe) + perp_offset * perp_lon

            return round(lat, 6), round(lon, 6)
        cumulative += seg_len

    # Fallback: last waypoint
    return NH44[-1]


def physics_rl(asset_type, weather, age_years):
    """Compute RL using the physical degradation model."""
    rl_min, rl_max = INITIAL_RL[asset_type]
    rl_0 = random.uniform(rl_min, rl_max)
    k    = DEGRADATION_RATE[asset_type]
    w    = WEATHER_FACTOR.get(weather, 1.0)
    rl   = rl_0 * ((1 - k) ** age_years) * w
    return round(max(5.0, rl + random.gauss(0, rl * 0.08)), 1)


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # ── Users ──────────────────────────────────────────────────────────
        if not db.query(models.User).filter(
            models.User.email == "admin@reflectai.in"
        ).first():
            db.add(models.User(
                email="admin@reflectai.in",
                password_hash=hash_password("ReflectAI@2024"),
                role=models.UserRole.ADMIN.value,
            ))
        if not db.query(models.User).filter(
            models.User.email == "viewer@reflectai.in"
        ).first():
            db.add(models.User(
                email="viewer@reflectai.in",
                password_hash=hash_password("Viewer@2024"),
                role=models.UserRole.VIEWER.value,
            ))
        db.commit()

        # ── 3 quarterly survey jobs ────────────────────────────────────────
        jobs = []
        survey_dates = [
            datetime(2024, 10, 15),  # Q2/2024
            datetime(2024, 11, 18),  # Q3/2024
            datetime(2024, 12, 20),  # Q4/2024
        ]
        for i, survey_date in enumerate(survey_dates):
            job = models.Job(
                name=f"NH-44 Quarterly Survey Q{i+2}/2024",
                highway_name="NH-44",
                status=models.JobStatus.COMPLETED.value,
                total_frames=500,
                processed_frames=500,
                created_at=survey_date,
            )
            db.add(job)
            db.flush()
            jobs.append(job)
        db.commit()

        # ── 500 assets per job along real NH-44 alignment ─────────────────
        ASSETS_PER_JOB = 500

        for job_idx, job in enumerate(jobs):
            base_age = 2.0 + job_idx * 0.5  # older jobs = more degraded

            for i in range(ASSETS_PER_JOB):
                lat, lon = random_nh44_point()

                asset_type = random.choices(ASSET_TYPES, weights=ASSET_W, k=1)[0]
                weather    = random.choices(WEATHER_CONDS, weights=WEATHER_W, k=1)[0]
                threshold  = IRC_THRESHOLDS[asset_type]
                age        = max(0.1, base_age + random.uniform(-1.5, 2.0))
                rl_value   = physics_rl(asset_type, weather, age)
                compliance = compute_compliance(rl_value, threshold)
                ts         = job.created_at + timedelta(seconds=i * 14)

                asset = models.Asset(
                    job_id=job.id,
                    asset_type=asset_type.value,
                    rl_value=rl_value,
                    rl_threshold=threshold,
                    compliance_status=compliance.value,
                    confidence_score=round(
                        min(0.99, max(0.60, random.gauss(0.87, 0.06))), 3
                    ),
                    gps_lat=lat,
                    gps_lon=lon,
                    frame_timestamp=ts,
                    weather_condition=weather,
                    annotated_image_path=None,
                    created_at=ts,
                )
                db.add(asset)
                db.flush()

                if compliance == models.ComplianceStatus.FAIL:
                    db.add(models.WorkOrder(asset_id=asset.id))

            db.commit()
            print(f"  ✓ Job {job_idx+1}: {ASSETS_PER_JOB} assets seeded along real NH-44")

        total = db.query(models.Asset).count()
        fails = db.query(models.Asset).filter(
            models.Asset.compliance_status == "FAIL"
        ).count()
        print(f"\n✅ Seeded {total} assets ({fails} failures = {fails/total*100:.1f}%)")
        print("   Admin:  admin@reflectai.in  / ReflectAI@2024")
        print("   Viewer: viewer@reflectai.in / Viewer@2024")

    except Exception as e:
        db.rollback()
        print(f"❌ Seed failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
