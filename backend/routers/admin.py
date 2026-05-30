"""
Admin router — user management, system stats, audit log (admin-only).
"""
import math
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.database import get_db
from backend.middleware.security import get_current_admin
from backend.models.models import User, VerificationRecord, AuditLog
from backend.schemas.schemas import UserResponse, AdminUserUpdate

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/users")
def list_users(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    search: str = Query("", description="Search by name or email"),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    query = db.query(User)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (User.email.ilike(pattern)) | (User.name.ilike(pattern))
        )

    total = query.count()
    pages = math.ceil(total / per_page) if total > 0 else 1

    users = query.order_by(User.created_at.desc()).offset(
        (page - 1) * per_page
    ).limit(per_page).all()

    items = []
    for u in users:
        verification_count = db.query(VerificationRecord).filter(
            VerificationRecord.user_id == u.id
        ).count()
        items.append({
            **UserResponse.model_validate(u).model_dump(),
            "verification_count": verification_count,
        })

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": pages,
    }


@router.put("/users/{user_id}/role")
def update_user_role(
    user_id: str,
    req: AdminUserUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")

    if target.id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot change your own role.")

    target.role = req.role
    db.commit()
    return {"message": f"User role updated to {req.role}.", "user": UserResponse.model_validate(target).model_dump()}


@router.delete("/users/{user_id}")
def delete_user(
    user_id: str,
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    target = db.query(User).filter(User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")

    if target.id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account.")

    target.is_active = False
    db.commit()
    return {"message": "User deactivated."}


@router.get("/stats")
def system_stats(
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    total_users = db.query(User).filter(User.is_active == True).count()  # noqa: E712
    total_verifications = db.query(VerificationRecord).count()
    real_count = db.query(VerificationRecord).filter(VerificationRecord.result == "REAL").count()
    fake_count = db.query(VerificationRecord).filter(VerificationRecord.result == "FAKE").count()
    error_count = db.query(VerificationRecord).filter(VerificationRecord.result == "ERROR").count()
    accuracy = (real_count / total_verifications * 100) if total_verifications > 0 else 0.0

    # Recent verifications across all users
    recent = db.query(VerificationRecord).order_by(
        VerificationRecord.created_at.desc()
    ).limit(10).all()
    recent_items = [
        {
            "id": r.id,
            "cert_id": r.cert_id,
            "filename": r.filename,
            "result": r.result,
            "confidence_score": r.confidence_score,
            "overall_score": r.overall_score,
            "elapsed_seconds": r.elapsed_seconds,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in recent
    ]

    return {
        "total_users": total_users,
        "total_verifications": total_verifications,
        "real_count": real_count,
        "fake_count": fake_count,
        "error_count": error_count,
        "accuracy_rate": round(accuracy, 1),
        "recent_verifications": recent_items,
    }


@router.get("/audit-log")
def get_audit_log(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    event_type: str = Query("", description="Filter by event type"),
    db: Session = Depends(get_db),
    admin: User = Depends(get_current_admin),
):
    query = db.query(AuditLog)
    if event_type:
        query = query.filter(AuditLog.event_type == event_type)

    total = query.count()
    pages = math.ceil(total / per_page) if total > 0 else 1

    logs = query.order_by(AuditLog.created_at.desc()).offset(
        (page - 1) * per_page
    ).limit(per_page).all()

    items = []
    for log_entry in logs:
        user_email = ""
        if log_entry.user_id:
            u = db.query(User).filter(User.id == log_entry.user_id).first()
            if u:
                user_email = u.email
        items.append({
            "id": log_entry.id,
            "user_email": user_email,
            "event_type": log_entry.event_type,
            "detail": log_entry.detail,
            "ip_address": log_entry.ip_address or "",
            "created_at": log_entry.created_at.isoformat() if log_entry.created_at else None,
        })

    return {"items": items, "total": total, "page": page, "per_page": per_page, "pages": pages}
