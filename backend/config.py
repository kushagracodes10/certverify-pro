"""
Application configuration loaded from environment variables.
All secrets and paths are configurable via .env file.
"""
import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent

# Security
SECRET_KEY: str = os.getenv("SECRET_KEY", "CHANGE-ME-IN-PRODUCTION")
ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
REFRESH_TOKEN_EXPIRE_DAYS: int = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))
ALGORITHM: str = "HS256"

# Database
DATABASE_URL: str = os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'certverify.db'}")

# SMTP / Email
SMTP_HOST: str = os.getenv("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT: int = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER: str = os.getenv("SMTP_USER", "")
SMTP_PASS: str = os.getenv("SMTP_PASS", "")
SMTP_MODE: str = os.getenv("SMTP_MODE", "console")  # "console" or "smtp"

# OTP
OTP_EXPIRY_MINUTES: int = int(os.getenv("OTP_EXPIRY_MINUTES", "5"))
OTP_MAX_ATTEMPTS: int = 5
OTP_RATE_LIMIT: int = 3  # max OTP requests per 10 min per email

# CORS
CORS_ORIGINS: list = os.getenv("CORS_ORIGINS", "http://localhost:8000").split(",")

# ML / AI Paths
MODEL_PATH: str = str(BASE_DIR / os.getenv("MODEL_PATH", "resnetmodel.keras"))
TEMPLATE_PATH: str = str(BASE_DIR / os.getenv("TEMPLATE_PATH", ""))
STUDENT_DB_PATH: str = str(BASE_DIR / os.getenv("STUDENT_DB_PATH", "student_data_50.csv"))
UNIVERSITY_DB_PATH: str = str(BASE_DIR / os.getenv("UNIVERSITY_DB_PATH", "jharkhand_universities.csv"))

# Upload
UPLOAD_DIR: str = str(BASE_DIR / os.getenv("UPLOAD_DIR", "uploads"))
MAX_UPLOAD_SIZE: int = 10 * 1024 * 1024  # 10MB

# Frontend
FRONTEND_DIR: str = str(BASE_DIR / "frontend")
