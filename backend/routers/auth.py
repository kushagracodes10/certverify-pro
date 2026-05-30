"""
Auth router — signup, login, OTP verification, token refresh, logout.
"""
import logging
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.schemas.schemas import (
    SignupRequest, LoginRequest, OTPRequest, OTPVerifyRequest,
    RefreshRequest, TokenResponse, UserResponse,
)
from backend.services.auth_service import (
    create_user, get_user_by_email, authenticate_user,
    create_access_token, create_refresh_token,
    validate_refresh_token, revoke_refresh_token,
    check_otp_rate_limit, create_otp_record, verify_otp,
    hash_password, verify_password,
)
from backend.services.email_service import send_otp_email
from backend.models.models import AuditLog, User
from backend.middleware.security import get_current_user
from backend.config import ACCESS_TOKEN_EXPIRE_MINUTES

logger = logging.getLogger("certverify.auth")
router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/signup", status_code=status.HTTP_201_CREATED)
def signup(req: SignupRequest, request: Request, db: Session = Depends(get_db)):
    existing = get_user_by_email(db, req.email)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = create_user(db, req.email, req.name, req.password, req.institution)

    # Auto-send OTP for email verification
    if check_otp_rate_limit(db, req.email):
        otp_code = create_otp_record(db, req.email, purpose="verify")
        send_otp_email(req.email, otp_code, purpose="verify")

    # Audit log
    audit = AuditLog(
        user_id=user.id,
        event_type="SIGNUP",
        detail=f"New account created: {req.email}",
        ip_address=request.client.host if request.client else "",
    )
    db.add(audit)
    db.commit()

    return {
        "message": "Account created. Please check your email for the verification code.",
        "user": UserResponse.model_validate(user),
    }


@router.post("/send-otp")
def send_otp(req: OTPRequest, db: Session = Depends(get_db)):
    user = get_user_by_email(db, req.email)
    if not user:
        # Don't reveal whether email exists
        return {"message": "If an account exists, an OTP has been sent."}

    if not check_otp_rate_limit(db, req.email):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many OTP requests. Please wait before trying again.",
        )

    otp_code = create_otp_record(db, req.email, purpose="verify")
    send_otp_email(req.email, otp_code, purpose="verify")

    return {"message": "If an account exists, an OTP has been sent."}


@router.post("/verify-otp")
def verify_otp_endpoint(req: OTPVerifyRequest, db: Session = Depends(get_db)):
    success, message = verify_otp(db, req.email, req.otp)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=message,
        )
    return {"message": message, "verified": True}


@router.post("/login", response_model=TokenResponse)
def login(req: LoginRequest, request: Request, db: Session = Depends(get_db)):
    user = authenticate_user(db, req.email, req.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_verified:
        # Send a fresh OTP to nudge verification
        if check_otp_rate_limit(db, req.email):
            otp_code = create_otp_record(db, req.email, purpose="verify")
            send_otp_email(req.email, otp_code, purpose="verify")
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email not verified. A new OTP has been sent to your email.",
        )

    access_token = create_access_token(user.id, user.role)
    refresh_token = create_refresh_token(db, user.id, remember_me=req.remember_me)

    # Audit log
    audit = AuditLog(
        user_id=user.id,
        event_type="LOGIN",
        detail=f"Login success: {user.email}",
        ip_address=request.client.host if request.client else "",
    )
    db.add(audit)
    db.commit()

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserResponse.model_validate(user),
    )


@router.post("/refresh", response_model=TokenResponse)
def refresh_token(req: RefreshRequest, db: Session = Depends(get_db)):
    user = validate_refresh_token(db, req.refresh_token)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        )

    # Rotate: revoke old, issue new
    revoke_refresh_token(db, req.refresh_token)
    new_access = create_access_token(user.id, user.role)
    new_refresh = create_refresh_token(db, user.id)

    return TokenResponse(
        access_token=new_access,
        refresh_token=new_refresh,
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        user=UserResponse.model_validate(user),
    )


@router.post("/logout")
def logout(
    request: Request,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    # Try to revoke the refresh token if provided
    body = {}
    try:
        import json
        raw = request._body if hasattr(request, '_body') else None
        if raw:
            body = json.loads(raw)
    except Exception:
        pass

    refresh = body.get("refresh_token", "")
    if refresh:
        revoke_refresh_token(db, refresh)

    audit = AuditLog(
        user_id=user.id,
        event_type="LOGOUT",
        detail=f"Logout: {user.email}",
        ip_address=request.client.host if request.client else "",
    )
    db.add(audit)
    db.commit()

    return {"message": "Logged out successfully."}


@router.get("/me", response_model=UserResponse)
def get_me(user: User = Depends(get_current_user)):
    return UserResponse.model_validate(user)
