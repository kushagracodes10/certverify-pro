"""
Certificate verification router — upload and verify certificates.
"""
import os
import uuid
import logging
import shutil
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.config import UPLOAD_DIR, MAX_UPLOAD_SIZE
from backend.middleware.security import get_current_user
from backend.models.models import User, VerificationRecord, AuditLog
from backend.services.verification_service import run_full_verification

logger = logging.getLogger("certverify.verify")
router = APIRouter(prefix="/api/verify", tags=["Verification"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".tiff", ".webp"}


@router.post("/upload")
def upload_and_verify(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    # Validate file type
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file provided.")

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    # Validate file size
    file.file.seek(0, 2)
    size = file.file.tell()
    file.file.seek(0)

    if size > MAX_UPLOAD_SIZE:
        raise HTTPException(
            status_code=400,
            detail=f"File too large. Maximum size is {MAX_UPLOAD_SIZE // (1024*1024)}MB.",
        )

    if size == 0:
        raise HTTPException(status_code=400, detail="Empty file.")

    # Save file
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    unique_name = f"{uuid.uuid4().hex}{ext}"
    save_path = os.path.join(UPLOAD_DIR, unique_name)

    try:
        with open(save_path, "wb") as f:
            shutil.copyfileobj(file.file, f)
    except Exception as e:
        logger.error(f"File save failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to save uploaded file.")

    # Run verification pipeline
    result = run_full_verification(
        db=db,
        user_id=user.id,
        file_path=save_path,
        filename=file.filename,
    )

    # Audit log
    audit = AuditLog(
        user_id=user.id,
        event_type="VERIFY",
        detail=f"Verified {file.filename}: {result.get('result', 'ERROR')} (score={result.get('overall_score', 0)}/4)",
    )
    db.add(audit)
    db.commit()

    return result


@router.get("/{verification_id}")
def get_verification(
    verification_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    record = db.query(VerificationRecord).filter(
        VerificationRecord.id == verification_id,
    ).first()

    if not record:
        raise HTTPException(status_code=404, detail="Verification record not found.")

    # Users can only view their own records unless admin
    if record.user_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Access denied.")

    return {
        "id": record.id,
        "cert_id": record.cert_id,
        "filename": record.filename,
        "result": record.result,
        "confidence_score": record.confidence_score,
        "overall_score": record.overall_score,
        "stages": [
            {
                "label": "University Authenticity",
                "icon": "🏛️",
                "passed": record.stage_university,
                "detail": f"University: {record.university_name}",
            },
            {
                "label": "Database Content Check",
                "icon": "📋",
                "passed": record.stage_database,
                "detail": f"Match score: {record.db_match_score:.2f}",
            },
            {
                "label": "AI Visual Analysis",
                "icon": "🤖",
                "passed": record.stage_ai,
                "detail": f"Confidence: {record.ai_confidence:.2f}",
            },
            {
                "label": "Structural Integrity",
                "icon": "🔐",
                "passed": record.stage_hash,
                "detail": f"Hash distance: {record.hash_distance}",
            },
        ],
        "university_name": record.university_name,
        "db_match_score": record.db_match_score,
        "ai_confidence": record.ai_confidence,
        "hash_distance": record.hash_distance,
        "ocr_text": record.ocr_text,
        "elapsed_seconds": record.elapsed_seconds,
        "created_at": record.created_at.isoformat() if record.created_at else None,
    }
