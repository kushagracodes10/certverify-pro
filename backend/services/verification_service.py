"""
Verification service — orchestrates the 4-stage certificate verification pipeline.
"""
import uuid
import time
import logging
import numpy as np
from typing import Dict, Any

from sqlalchemy.orm import Session

from backend.models.models import VerificationRecord
from backend.services.ai_service import (
    predict_certificate,
    extract_text,
    verify_university_authenticity,
    verify_with_database,
    get_image_hash_verdict,
    get_model_loader,
)

logger = logging.getLogger("certverify.verification")


def _sanitize(val):
    """Convert numpy types to native Python types for JSON serialization."""
    if val is None:
        return val
    if isinstance(val, (np.integer,)):
        return int(val)
    if isinstance(val, (np.floating,)):
        return float(val)
    if isinstance(val, np.ndarray):
        return val.tolist()
    return val


def run_full_verification(
    db: Session,
    user_id: str,
    file_path: str,
    filename: str,
) -> Dict[str, Any]:
    """
    Execute the complete 4-stage verification pipeline:
      1. University Authenticity (OCR + fuzzy match)
      2. Database Content Check (OCR + student DB)
      3. AI Visual Check (ResNet50)
      4. Structural Integrity (perceptual hash)

    Returns a structured result dict and persists to database.
    """
    start_time = time.time()
    cert_id = str(uuid.uuid4())[:8].upper()

    loader = get_model_loader()
    if not loader.is_loaded:
        loader.load()
        if not loader.is_loaded:
            return _build_error_result(
                cert_id, filename, f"AI model not loaded: {loader.error}", time.time() - start_time
            )

    # Initialize stage results with defaults
    ocr_text = ""
    uni_verified = False
    uni_name = "OCR unavailable"
    uni_detail = "OCR not available — Tesseract may not be installed"
    db_verified = False
    db_score = 0.0
    ai_verified = False
    resnet_prob = 0.0
    hash_verified = False
    hash_distance = None
    stage_errors = []

    try:
        # Stage 1: OCR + University Verification
        try:
            ocr_result = extract_text(file_path)
            ocr_text = ocr_result["full_text"]
            if ocr_text.strip():
                uni_verified, uni_name = verify_university_authenticity(ocr_text)
                uni_detail = f"Matched: {uni_name}" if uni_verified else f"Not found: {uni_name}"
            else:
                uni_name = "No text extracted"
                uni_detail = "Could not extract text from image"
        except Exception as e:
            logger.warning(f"OCR stage failed: {e}")
            stage_errors.append(f"OCR: {e}")
            uni_detail = f"OCR failed: {str(e)[:80]}"

        # Stage 2: Database Content Check
        try:
            if ocr_text.strip():
                best_match, db_score = verify_with_database({"full_text": ocr_text, "words": ocr_text.split()})
                db_verified = best_match is not None and db_score >= 0.6
        except Exception as e:
            logger.warning(f"DB check stage failed: {e}")
            stage_errors.append(f"DB: {e}")

        # Stage 3: AI Visual Classification (independent of OCR)
        try:
            resnet_label, resnet_prob = predict_certificate(file_path)
            resnet_prob = float(resnet_prob)
            ai_verified = resnet_prob >= 0.55
        except Exception as e:
            logger.warning(f"AI stage failed: {e}")
            stage_errors.append(f"AI: {e}")

        # Stage 4: Structural Integrity / Hash (independent of OCR)
        try:
            hash_verdict, hash_distance = get_image_hash_verdict(file_path)
            hash_distance = int(hash_distance) if hash_distance is not None else None
            hash_verified = hash_distance is not None and hash_distance <= 6
        except Exception as e:
            logger.warning(f"Hash stage failed: {e}")
            stage_errors.append(f"Hash: {e}")

        elapsed = round(time.time() - start_time, 2)

        # Overall determination
        stages_passed = sum([uni_verified, db_verified, ai_verified, hash_verified])
        overall_score = stages_passed

        # If at least AI + hash ran, make a determination
        if ai_verified and hash_verified:
            overall_result = "REAL" if stages_passed >= 3 else "FAKE"
        elif stages_passed == 4:
            overall_result = "REAL"
        else:
            overall_result = "FAKE"

        confidence = _calculate_confidence(
            uni_verified, db_score, resnet_prob, hash_distance, hash_verified
        )

        # Persist to database
        record = VerificationRecord(
            user_id=user_id,
            cert_id=cert_id,
            filename=filename,
            file_path=file_path,
            result=overall_result,
            confidence_score=confidence,
            overall_score=overall_score,
            stage_university=uni_verified,
            stage_database=db_verified,
            stage_ai=ai_verified,
            stage_hash=hash_verified,
            university_name=uni_name,
            db_match_score=round(float(db_score), 4),
            ai_confidence=round(float(resnet_prob), 4),
            hash_distance=int(hash_distance) if hash_distance is not None else -1,
            ocr_text=ocr_text[:5000],
            elapsed_seconds=elapsed,
        )
        db.add(record)
        db.commit()
        db.refresh(record)

        logger.info(f"Verification {cert_id}: {overall_result} (score={overall_score}/4, conf={confidence:.1f}%)")
        if stage_errors:
            logger.warning(f"Verification {cert_id} had stage errors: {stage_errors}")

        return {
            "id": record.id,
            "cert_id": cert_id,
            "filename": filename,
            "result": overall_result,
            "confidence_score": round(float(confidence), 1),
            "overall_score": overall_score,
            "stages": [
                {
                    "label": "University Authenticity",
                    "icon": "🏛️",
                    "passed": uni_verified,
                    "detail": uni_detail,
                },
                {
                    "label": "Database Content Check",
                    "icon": "📋",
                    "passed": db_verified,
                    "detail": f"Match score: {db_score:.2f} (threshold: 0.60)",
                },
                {
                    "label": "AI Visual Analysis",
                    "icon": "🤖",
                    "passed": ai_verified,
                    "detail": f"Confidence: {resnet_prob:.2f} (threshold: 0.55)",
                },
                {
                    "label": "Structural Integrity",
                    "icon": "🔐",
                    "passed": hash_verified,
                    "detail": f"Hash distance: {hash_distance} (threshold: ≤6)" if hash_distance is not None else "Could not compute hash",
                },
            ],
            "university_name": uni_name,
            "db_match_score": round(float(db_score), 2),
            "ai_confidence": round(float(resnet_prob), 4),
            "hash_distance": int(hash_distance) if hash_distance is not None else -1,
            "ocr_text": ocr_text[:5000],
            "elapsed_seconds": elapsed,
            "created_at": record.created_at.isoformat() if record.created_at else None,
        }

    except Exception as e:
        elapsed = round(time.time() - start_time, 2)
        logger.error(f"Verification failed for {cert_id}: {e}", exc_info=True)

        record = VerificationRecord(
            user_id=user_id,
            cert_id=cert_id,
            filename=filename,
            file_path=file_path,
            result="ERROR",
            elapsed_seconds=elapsed,
            raw_report=str(e),
        )
        db.add(record)
        db.commit()

        return _build_error_result(cert_id, filename, str(e), elapsed)


def _calculate_confidence(
    uni_verified: bool,
    db_score: float,
    ai_prob: float,
    hash_distance: int | None,
    hash_verified: bool,
) -> float:
    """Calculate overall confidence percentage (0-100)."""
    score = 0.0
    # University: 25% weight
    score += 25.0 if uni_verified else 0.0
    # Database: 25% weight, scaled by match score
    score += 25.0 * min(db_score / 0.6, 1.0) if db_score > 0 else 0.0
    # AI: 25% weight, scaled by probability
    score += 25.0 * min(ai_prob / 0.55, 1.0) if ai_prob > 0 else 0.0
    # Hash: 25% weight
    if hash_distance is not None:
        if hash_distance <= 3:
            score += 25.0
        elif hash_distance <= 6:
            score += 15.0
        elif hash_distance <= 10:
            score += 5.0
    return min(score, 100.0)


def _build_error_result(cert_id: str, filename: str, error: str, elapsed: float) -> Dict[str, Any]:
    return {
        "id": "",
        "cert_id": cert_id,
        "filename": filename,
        "result": "ERROR",
        "confidence_score": 0.0,
        "overall_score": 0,
        "stages": [],
        "university_name": "",
        "db_match_score": 0.0,
        "ai_confidence": 0.0,
        "hash_distance": -1,
        "ocr_text": "",
        "elapsed_seconds": elapsed,
        "error": error,
        "created_at": None,
    }
