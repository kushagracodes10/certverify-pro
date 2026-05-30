"""
Authentication service — JWT tokens, password hashing, OTP management.
"""
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple

from jose import jwt, JWTError
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from backend.config import (
    SECRET_KEY, ALGORITHM,
    ACCESS_TOKEN_EXPIRE_MINUTES, REFRESH_TOKEN_EXPIRE_DAYS,
    OTP_EXPIRY_MINUTES, OTP_MAX_ATTEMPTS, OTP_RATE_LIMIT,
)
from backend.models.models import User, OTPRecord, RefreshToken


pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(user_id: str, role: str, expires_minutes: Optional[int] = None) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=expires_minutes or ACCESS_TOKEN_EXPIRE_MINUTES
    )
    payload = {
        "sub": user_id,
        "role": role,
        "exp": expire,
        "type": "access",
    }
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


def create_refresh_token_value() -> str:
    return secrets.token_urlsafe(48)


def decode_access_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        if payload.get("type") != "access":
            return None
        return payload
    except JWTError:
        return None


def generate_otp() -> str:
    return f"{secrets.randbelow(900000) + 100000}"


def create_user(db: Session, email: str, name: str, password: str, institution: str = "") -> User:
    user = User(
        email=email.lower().strip(),
        name=name.strip(),
        password_hash=hash_password(password),
        institution=institution.strip(),
        role="user",
        is_verified=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def get_user_by_email(db: Session, email: str) -> Optional[User]:
    return db.query(User).filter(User.email == email.lower().strip()).first()


def get_user_by_id(db: Session, user_id: str) -> Optional[User]:
    return db.query(User).filter(User.id == user_id).first()


def authenticate_user(db: Session, email: str, password: str) -> Optional[User]:
    user = get_user_by_email(db, email)
    if not user or not verify_password(password, user.password_hash):
        return None
    if not user.is_active:
        return None
    return user


def check_otp_rate_limit(db: Session, email: str) -> bool:
    ten_minutes_ago = datetime.now(timezone.utc) - timedelta(minutes=10)
    count = db.query(OTPRecord).filter(
        OTPRecord.email == email.lower().strip(),
        OTPRecord.created_at >= ten_minutes_ago,
    ).count()
    return count < OTP_RATE_LIMIT


def create_otp_record(db: Session, email: str, purpose: str = "verify") -> str:
    otp_code = generate_otp()
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=OTP_EXPIRY_MINUTES)

    # Invalidate any existing unused OTPs for this email
    db.query(OTPRecord).filter(
        OTPRecord.email == email.lower().strip(),
        OTPRecord.is_used == False,  # noqa: E712
    ).update({"is_used": True})

    record = OTPRecord(
        email=email.lower().strip(),
        otp_code=otp_code,
        purpose=purpose,
        expires_at=expires_at,
    )
    db.add(record)
    db.commit()
    return otp_code


def verify_otp(db: Session, email: str, otp: str) -> Tuple[bool, str]:
    record = db.query(OTPRecord).filter(
        OTPRecord.email == email.lower().strip(),
        OTPRecord.is_used == False,  # noqa: E712
    ).order_by(OTPRecord.created_at.desc()).first()

    if not record:
        return False, "No OTP found. Please request a new one."

    if record.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        record.is_used = True
        db.commit()
        return False, "OTP has expired. Please request a new one."

    if record.attempts >= OTP_MAX_ATTEMPTS:
        record.is_used = True
        db.commit()
        return False, "Too many failed attempts. Please request a new OTP."

    if record.otp_code != otp:
        record.attempts += 1
        db.commit()
        return False, f"Invalid OTP. {OTP_MAX_ATTEMPTS - record.attempts} attempts remaining."

    record.is_used = True
    db.commit()

    # Mark user as verified
    user = get_user_by_email(db, email)
    if user and not user.is_verified:
        user.is_verified = True
        db.commit()

    return True, "Email verified successfully."


def create_refresh_token(db: Session, user_id: str, remember_me: bool = False) -> str:
    token_value = create_refresh_token_value()
    days = REFRESH_TOKEN_EXPIRE_DAYS * (4 if remember_me else 1)
    expires_at = datetime.now(timezone.utc) + timedelta(days=days)

    token = RefreshToken(
        user_id=user_id,
        token=token_value,
        expires_at=expires_at,
    )
    db.add(token)
    db.commit()
    return token_value


def validate_refresh_token(db: Session, token_value: str) -> Optional[User]:
    token = db.query(RefreshToken).filter(
        RefreshToken.token == token_value,
        RefreshToken.is_revoked == False,  # noqa: E712
    ).first()

    if not token:
        return None

    if token.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        token.is_revoked = True
        db.commit()
        return None

    user = get_user_by_id(db, token.user_id)
    if not user or not user.is_active:
        return None

    return user


def revoke_refresh_token(db: Session, token_value: str) -> None:
    db.query(RefreshToken).filter(
        RefreshToken.token == token_value
    ).update({"is_revoked": True})
    db.commit()


def revoke_all_user_tokens(db: Session, user_id: str) -> None:
    db.query(RefreshToken).filter(
        RefreshToken.user_id == user_id,
        RefreshToken.is_revoked == False,  # noqa: E712
    ).update({"is_revoked": True})
    db.commit()
