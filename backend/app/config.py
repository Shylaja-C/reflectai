from pydantic_settings import BaseSettings
from pathlib import Path
import secrets
import sys


class Settings(BaseSettings):
    # Database — default SQLite for local dev, set PostgreSQL in production
    DATABASE_URL: str = "sqlite:///./reflectai.db"

    # Security — MUST be overridden in production via environment variable
    SECRET_KEY: str = ""
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # Storage
    UPLOAD_DIR: str = "./uploads"
    ANNOTATED_DIR: str = "./annotated"

    # CORS — comma-separated list of extra allowed origins
    EXTRA_CORS_ORIGINS: str = ""

    # File upload limits
    MAX_UPLOAD_SIZE_MB: int = 500
    ALLOWED_EXTENSIONS: str = ".mp4,.jpg,.jpeg,.png"

    class Config:
        env_file = ".env"

    def validate_secret(self):
        if not self.SECRET_KEY or self.SECRET_KEY == "dev-secret-key-change-in-production":
            if "pytest" not in sys.modules:
                print("⚠  WARNING: SECRET_KEY not set. Generating ephemeral key.")
                print("   Set SECRET_KEY in .env for production.")
            self.SECRET_KEY = secrets.token_hex(32)


settings = Settings()
settings.validate_secret()

# Ensure directories exist
Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
Path(settings.ANNOTATED_DIR).mkdir(parents=True, exist_ok=True)
