"""
Health check and system status endpoints.
"""
import time
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text

from backend.database import get_db
from backend.services.ai_service import get_model_loader

router = APIRouter(tags=["Health"])

_start_time = time.time()


@router.get("/health")
def health_check():
    return {"status": "healthy", "version": "2.0.0"}


@router.get("/api/status")
def system_status(db: Session = Depends(get_db)):
    # Check database
    db_ok = False
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        pass

    # Check model
    loader = get_model_loader()

    from backend.models.models import User, VerificationRecord
    total_users = db.query(User).count() if db_ok else 0
    total_verifications = db.query(VerificationRecord).count() if db_ok else 0

    return {
        "status": "healthy" if db_ok else "degraded",
        "version": "2.0.0",
        "uptime_seconds": round(time.time() - _start_time, 1),
        "model_loaded": loader.is_loaded,
        "database_connected": db_ok,
        "total_users": total_users,
        "total_verifications": total_verifications,
    }
