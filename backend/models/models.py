"""
SQLAlchemy ORM models for CertVerify Pro.
"""
import uuid
from datetime import datetime, timezone
from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, Text, ForeignKey, Index
)
from sqlalchemy.orm import relationship
from backend.database import Base


def generate_uuid():
    return str(uuid.uuid4())


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, nullable=False, index=True)
    name = Column(String(255), nullable=False)
    password_hash = Column(String(255), nullable=False)
    institution = Column(String(255), default="")
    role = Column(String(20), default="user")  # "user" or "admin"
    is_verified = Column(Boolean, default=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utcnow)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow)

    verifications = relationship("VerificationRecord", back_populates="user", lazy="dynamic")
    audit_logs = relationship("AuditLog", back_populates="user", lazy="dynamic")
    refresh_tokens = relationship("RefreshToken", back_populates="user", lazy="dynamic")


class OTPRecord(Base):
    __tablename__ = "otp_records"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), nullable=False, index=True)
    otp_code = Column(String(6), nullable=False)
    purpose = Column(String(20), default="verify")  # "verify" or "login"
    attempts = Column(Integer, default=0)
    is_used = Column(Boolean, default=False)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=utcnow)

    __table_args__ = (
        Index("ix_otp_email_active", "email", "is_used", "expires_at"),
    )


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    token = Column(String(255), unique=True, nullable=False, index=True)
    is_revoked = Column(Boolean, default=False)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=utcnow)

    user = relationship("User", back_populates="refresh_tokens")


class VerificationRecord(Base):
    __tablename__ = "verification_records"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    cert_id = Column(String(8), nullable=False, index=True)
    filename = Column(String(255), default="")
    file_path = Column(String(500), default="")
    result = Column(String(20), nullable=False)  # "REAL", "FAKE", "ERROR"
    confidence_score = Column(Float, default=0.0)
    overall_score = Column(Integer, default=0)  # 0-4 stages passed

    # Per-stage results stored as JSON strings
    stage_university = Column(Boolean, default=False)
    stage_database = Column(Boolean, default=False)
    stage_ai = Column(Boolean, default=False)
    stage_hash = Column(Boolean, default=False)

    university_name = Column(String(255), default="")
    db_match_score = Column(Float, default=0.0)
    ai_confidence = Column(Float, default=0.0)
    hash_distance = Column(Integer, default=-1)
    ocr_text = Column(Text, default="")
    raw_report = Column(Text, default="")

    elapsed_seconds = Column(Float, default=0.0)
    created_at = Column(DateTime, default=utcnow)

    user = relationship("User", back_populates="verifications")

    __table_args__ = (
        Index("ix_verification_user_date", "user_id", "created_at"),
    )


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    event_type = Column(String(30), nullable=False)  # LOGIN, LOGOUT, VERIFY, SIGNUP, etc.
    detail = Column(Text, default="")
    ip_address = Column(String(45), default="")
    created_at = Column(DateTime, default=utcnow)

    user = relationship("User", back_populates="audit_logs")

    __table_args__ = (
        Index("ix_audit_type_date", "event_type", "created_at"),
    )
