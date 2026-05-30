"""
History router — verification history with filtering, pagination, and CSV export.
"""
import csv
import io
import math
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func

from backend.database import get_db
from backend.middleware.security import get_current_user
from backend.models.models import User, VerificationRecord

router = APIRouter(prefix="/api/history", tags=["History"])


@router.get("")
def get_history(
    page: int = Query(1, ge=1),
    per_page: int = Query(15, ge=1, le=100),
    result_filter: str = Query("", description="Filter by result: REAL, FAKE, ERROR, or empty for all"),
    date_from: str = Query("", description="Filter from date (YYYY-MM-DD)"),
    date_to: str = Query("", description="Filter to date (YYYY-MM-DD)"),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    query = db.query(VerificationRecord).filter(VerificationRecord.user_id == user.id)

    if result_filter and result_filter in ("REAL", "FAKE", "ERROR"):
        query = query.filter(VerificationRecord.result == result_filter)

    if date_from:
        try:
            dt = datetime.strptime(date_from, "%Y-%m-%d").replace(tzinfo=timezone.utc)
            query = query.filter(VerificationRecord.created_at >= dt)
        except ValueError:
            pass

    if date_to:
        try:
            dt = datetime.strptime(date_to, "%Y-%m-%d").replace(
                hour=23, minute=59, second=59, tzinfo=timezone.utc
            )
            query = query.filter(VerificationRecord.created_at <= dt)
        except ValueError:
            pass

    total = query.count()
    pages = math.ceil(total / per_page) if total > 0 else 1

    records = query.order_by(
        VerificationRecord.created_at.desc()
    ).offset((page - 1) * per_page).limit(per_page).all()

    items = [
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
        for r in records
    ]

    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "pages": pages,
    }


@router.get("/export")
def export_history(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    records = db.query(VerificationRecord).filter(
        VerificationRecord.user_id == user.id
    ).order_by(VerificationRecord.created_at.desc()).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Cert ID", "Filename", "Result", "Confidence %", "Score",
        "University", "DB Match", "AI Confidence", "Hash Distance",
        "Time (s)", "Date",
    ])
    for r in records:
        writer.writerow([
            r.cert_id, r.filename, r.result, f"{r.confidence_score:.1f}",
            f"{r.overall_score}/4", r.university_name,
            f"{r.db_match_score:.2f}", f"{r.ai_confidence:.2f}",
            r.hash_distance, f"{r.elapsed_seconds:.2f}",
            r.created_at.strftime("%Y-%m-%d %H:%M:%S") if r.created_at else "",
        ])

    output.seek(0)
    return StreamingResponse(
        output,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=certverify_history.csv"},
    )


@router.get("/stats")
def get_stats(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    base = db.query(VerificationRecord).filter(VerificationRecord.user_id == user.id)
    total = base.count()
    real_count = base.filter(VerificationRecord.result == "REAL").count()
    fake_count = base.filter(VerificationRecord.result == "FAKE").count()
    error_count = base.filter(VerificationRecord.result == "ERROR").count()
    accuracy = (real_count / total * 100) if total > 0 else 0.0

    recent = base.order_by(VerificationRecord.created_at.desc()).limit(5).all()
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
        "total_verifications": total,
        "real_count": real_count,
        "fake_count": fake_count,
        "error_count": error_count,
        "accuracy_rate": round(accuracy, 1),
        "total_users": 0,
        "recent_verifications": recent_items,
    }
