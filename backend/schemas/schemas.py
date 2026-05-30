"""
Pydantic schemas for request/response validation across all API endpoints.
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime


# ============================================================================
#  AUTH SCHEMAS
# ============================================================================

class SignupRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255, description="User email address")
    name: str = Field(..., min_length=2, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    institution: str = Field(default="", max_length=255)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)
    remember_me: bool = False


class OTPRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)


class OTPVerifyRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=255)
    otp: str = Field(..., min_length=6, max_length=6)


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: "UserResponse"


class RefreshRequest(BaseModel):
    refresh_token: str


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=6, max_length=128)


# ============================================================================
#  USER SCHEMAS
# ============================================================================

class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    institution: str
    role: str
    is_verified: bool
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=255)
    institution: Optional[str] = Field(None, max_length=255)


class AdminUserUpdate(BaseModel):
    role: str = Field(..., pattern="^(user|admin)$")


# ============================================================================
#  VERIFICATION SCHEMAS
# ============================================================================

class StageResult(BaseModel):
    label: str
    icon: str
    passed: bool
    detail: str = ""


class VerificationResponse(BaseModel):
    id: str
    cert_id: str
    filename: str
    result: str
    confidence_score: float
    overall_score: int
    stages: List[StageResult]
    university_name: str
    db_match_score: float
    ai_confidence: float
    hash_distance: int
    ocr_text: str
    elapsed_seconds: float
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class VerificationListItem(BaseModel):
    id: str
    cert_id: str
    filename: str
    result: str
    confidence_score: float
    overall_score: int
    elapsed_seconds: float
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class HistoryResponse(BaseModel):
    items: List[VerificationListItem]
    total: int
    page: int
    per_page: int
    pages: int


# ============================================================================
#  STATS / ADMIN SCHEMAS
# ============================================================================

class DashboardStats(BaseModel):
    total_verifications: int
    real_count: int
    fake_count: int
    error_count: int
    accuracy_rate: float
    total_users: int
    recent_verifications: List[VerificationListItem]


class AuditLogEntry(BaseModel):
    id: str
    user_email: Optional[str] = ""
    event_type: str
    detail: str
    ip_address: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class AuditLogResponse(BaseModel):
    items: List[AuditLogEntry]
    total: int


class SystemStatus(BaseModel):
    status: str
    version: str
    uptime_seconds: float
    model_loaded: bool
    database_connected: bool
    total_users: int
    total_verifications: int


# Resolve forward references
TokenResponse.model_rebuild()
