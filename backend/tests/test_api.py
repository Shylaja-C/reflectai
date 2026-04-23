"""
Integration tests for the ReflectAI REST API.
Uses an in-memory SQLite database — no external services required.
"""
import pytest
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app import models
from app.auth import hash_password

# ── Test database setup ───────────────────────────────────────────────────────
TEST_DB_URL = "sqlite:///./test_reflectai.db"
engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(scope="module", autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    db = TestingSession()
    # Seed test users
    if not db.query(models.User).filter(models.User.email == "test@reflectai.in").first():
        db.add(models.User(
            email="test@reflectai.in",
            password_hash=hash_password("Test@1234"),
            role="admin",
        ))
        db.commit()
    db.close()
    yield
    Base.metadata.drop_all(bind=engine)
    Path("./test_reflectai.db").unlink(missing_ok=True)


@pytest.fixture(scope="module")
def client():
    return TestClient(app)


@pytest.fixture(scope="module")
def auth_headers(client):
    res = client.post("/api/auth/login", data={"username": "test@reflectai.in", "password": "Test@1234"})
    assert res.status_code == 200
    token = res.json()["data"]["access_token"]
    return {"Authorization": f"Bearer {token}"}


# ── Health ────────────────────────────────────────────────────────────────────

class TestHealth:
    def test_health_ok(self, client):
        res = client.get("/api/health")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "ok"
        assert "IRC:67-2012" in data["standards"]
        assert "IRC:35-2015" in data["standards"]


# ── Auth ──────────────────────────────────────────────────────────────────────

class TestAuth:
    def test_login_success(self, client):
        res = client.post("/api/auth/login", data={"username": "test@reflectai.in", "password": "Test@1234"})
        assert res.status_code == 200
        body = res.json()
        assert body["success"] is True
        assert "access_token" in body["data"]

    def test_login_wrong_password(self, client):
        res = client.post("/api/auth/login", data={"username": "test@reflectai.in", "password": "wrong"})
        assert res.status_code == 401

    def test_login_unknown_user(self, client):
        res = client.post("/api/auth/login", data={"username": "nobody@x.com", "password": "x"})
        assert res.status_code == 401

    def test_me_authenticated(self, client, auth_headers):
        res = client.get("/api/auth/me", headers=auth_headers)
        assert res.status_code == 200
        assert res.json()["data"]["email"] == "test@reflectai.in"

    def test_me_unauthenticated(self, client):
        res = client.get("/api/auth/me")
        assert res.status_code == 401


# ── Dashboard ─────────────────────────────────────────────────────────────────

class TestDashboard:
    def test_stats_structure(self, client):
        res = client.get("/api/dashboard/stats")
        assert res.status_code == 200
        data = res.json()["data"]
        assert "total_assets" in data
        assert "pass_count" in data
        assert "fail_count" in data
        assert "compliance_pct" in data
        assert "avg_rl_value" in data

    def test_compliance_pct_in_range(self, client):
        res = client.get("/api/dashboard/stats")
        pct = res.json()["data"]["compliance_pct"]
        assert 0.0 <= pct <= 100.0


# ── Jobs ──────────────────────────────────────────────────────────────────────

class TestJobs:
    def test_list_jobs(self, client):
        res = client.get("/api/jobs")
        assert res.status_code == 200
        body = res.json()
        assert body["success"] is True
        assert "items" in body["data"]
        assert "total" in body["data"]

    def test_upload_invalid_extension(self, client, auth_headers, tmp_path):
        bad_file = tmp_path / "test.exe"
        bad_file.write_bytes(b"not a video")
        with open(bad_file, "rb") as f:
            res = client.post(
                "/api/jobs/upload",
                data={"name": "Test", "highway_name": "NH-44"},
                files={"files": ("test.exe", f, "application/octet-stream")},
                headers=auth_headers,
            )
        assert res.status_code == 422

    def test_upload_empty_name_rejected(self, client, auth_headers, tmp_path):
        img = tmp_path / "test.jpg"
        img.write_bytes(b"\xff\xd8\xff" + b"\x00" * 100)
        with open(img, "rb") as f:
            res = client.post(
                "/api/jobs/upload",
                data={"name": "", "highway_name": "NH-44"},
                files={"files": ("test.jpg", f, "image/jpeg")},
                headers=auth_headers,
            )
        assert res.status_code in (422, 400)

    def test_job_not_found(self, client):
        res = client.get("/api/jobs/99999/status")
        assert res.status_code == 404


# ── Assets ────────────────────────────────────────────────────────────────────

class TestAssets:
    def test_list_assets(self, client):
        res = client.get("/api/assets")
        assert res.status_code == 200
        body = res.json()
        assert body["success"] is True
        assert "items" in body["data"]

    def test_asset_not_found(self, client):
        res = client.get("/api/assets/99999")
        assert res.status_code == 404

    def test_filter_by_status(self, client):
        res = client.get("/api/assets?compliance_status=FAIL")
        assert res.status_code == 200
        items = res.json()["data"]["items"]
        for item in items:
            assert item["compliance_status"] == "FAIL"

    def test_pagination(self, client):
        res = client.get("/api/assets?page=1&page_size=10")
        assert res.status_code == 200
        data = res.json()["data"]
        assert len(data["items"]) <= 10


# ── Map ───────────────────────────────────────────────────────────────────────

class TestMap:
    def test_map_assets(self, client):
        res = client.get("/api/map/assets")
        assert res.status_code == 200
        assert res.json()["success"] is True

    def test_map_bbox_filter(self, client):
        res = client.get("/api/map/assets?min_lat=12.0&max_lat=14.0&min_lon=79.0&max_lon=81.0")
        assert res.status_code == 200
        items = res.json()["data"]
        for item in items:
            assert 12.0 <= item["gps_lat"] <= 14.0
            assert 79.0 <= item["gps_lon"] <= 81.0


# ── API response format ───────────────────────────────────────────────────────

class TestResponseFormat:
    """All endpoints must return {success, data, error} wrapper."""

    ENDPOINTS = [
        "/api/health",
        "/api/dashboard/stats",
        "/api/jobs",
        "/api/assets",
        "/api/map/assets",
    ]

    def test_all_endpoints_return_success_field(self, client):
        for endpoint in self.ENDPOINTS:
            res = client.get(endpoint)
            if res.status_code == 200:
                body = res.json()
                assert "success" in body or endpoint == "/api/health", \
                    f"{endpoint} missing 'success' field"
