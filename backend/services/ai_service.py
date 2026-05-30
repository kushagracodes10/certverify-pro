"""
AI Service — Certificate analysis pipeline.
Preserves ALL original ML logic from the Gradio app:
  - ResNet50 classification (real vs fake)
  - Tesseract OCR text extraction
  - University authenticity verification (fuzzy matching)
  - Student database cross-reference
  - Perceptual hash structural integrity check
"""
import os
import logging
import threading

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'

import cv2
import numpy as np
import pandas as pd
import pytesseract
from PIL import Image
import imagehash
from thefuzz import process, fuzz
from pytesseract import Output
from difflib import SequenceMatcher
from typing import Optional, Tuple, Dict, Any

from backend.config import MODEL_PATH, TEMPLATE_PATH, STUDENT_DB_PATH, UNIVERSITY_DB_PATH

logger = logging.getLogger("certverify.ai")

# Tesseract path for Windows
if os.name == 'nt':
    tesseract_path = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
    if os.path.exists(tesseract_path):
        pytesseract.pytesseract.tesseract_cmd = tesseract_path

IMG_SIZE = (224, 224)


class ModelLoader:
    """Thread-safe singleton loader for the ResNet model."""

    _instance = None
    _lock = threading.Lock()
    _model = None
    _loaded = False
    _error = None

    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = cls()
        return cls._instance

    def load(self):
        if self._loaded:
            return

        with self._lock:
            if self._loaded:
                return
            try:
                import tensorflow as tf
                if os.path.exists(MODEL_PATH):
                    self._model = tf.keras.models.load_model(MODEL_PATH)
                    self._loaded = True
                    logger.info(f"ResNet model loaded from {MODEL_PATH}")
                    print(f"[OK] ResNet model loaded from {MODEL_PATH}")
                else:
                    self._error = f"Model file not found: {MODEL_PATH}"
                    logger.error(self._error)
            except Exception as e:
                self._error = str(e)
                logger.error(f"Failed to load ResNet model: {e}")

    @property
    def model(self):
        if not self._loaded:
            self.load()
        return self._model

    @property
    def is_loaded(self) -> bool:
        return self._loaded and self._model is not None

    @property
    def error(self) -> Optional[str]:
        return self._error


# Global model loader instance
_model_loader = ModelLoader.get_instance()


def get_model_loader() -> ModelLoader:
    return _model_loader


def predict_certificate(img_path: str) -> Tuple[str, float]:
    """
    Use ResNet50 to classify a certificate image as real or fake.
    Returns (label, confidence_score).
    """
    import tensorflow as tf
    from tensorflow.keras.applications.resnet import preprocess_input

    loader = get_model_loader()
    if not loader.is_loaded:
        raise ValueError(f"ResNet model is not loaded: {loader.error}")

    model = loader.model
    img = tf.io.read_file(img_path)
    img = tf.image.decode_image(img, channels=3)
    img = tf.image.resize(img, IMG_SIZE)
    img = preprocess_input(img)
    img = tf.expand_dims(img, axis=0)
    pred = model.predict(img, verbose=0)[0][0]
    label = "Real Certificate" if pred >= 0.6 else "Fake Certificate"
    return label, float(pred)


def extract_text(image_path: str) -> Dict[str, Any]:
    """
    Extract text from a certificate image using Tesseract OCR.
    Returns dict with full_text and words list.
    """
    img = cv2.imread(image_path)
    if img is None:
        raise ValueError(f"Could not read image: {image_path}")

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    _, img_proc = cv2.threshold(gray, 150, 255, cv2.THRESH_BINARY)
    data = pytesseract.image_to_data(img_proc, output_type=Output.DICT)
    words = [word for word in data["text"] if word.strip() != ""]
    full_text = " ".join(words)
    return {"full_text": full_text, "words": words}


def verify_university_authenticity(
    ocr_text: str, score_cutoff: int = 85
) -> Tuple[bool, str]:
    """
    Check if the university name in OCR text matches a recognized institution.
    Uses fuzzy matching against the university database.
    """
    try:
        possible_name_chunk = " ".join(ocr_text.split()[:10])
        if not os.path.exists(UNIVERSITY_DB_PATH):
            return False, f"University DB not found: {UNIVERSITY_DB_PATH}"

        uni_df = pd.read_csv(UNIVERSITY_DB_PATH)
        uni_list = uni_df['Name of the University'].tolist()
        best_match = process.extractOne(
            possible_name_chunk, uni_list,
            scorer=fuzz.token_set_ratio,
            score_cutoff=score_cutoff
        )
        if best_match:
            return True, best_match[0]
        else:
            return False, "No Matching University Found"
    except FileNotFoundError:
        return False, f"University DB not found: {UNIVERSITY_DB_PATH}"
    except Exception as e:
        return False, f"University check error: {e}"


def text_contains_field(ocr_text: str, field_value: str, threshold: float = 0.8) -> bool:
    """Check if a database field value appears in the OCR text."""
    if not isinstance(field_value, str) or field_value.strip() == "":
        return False
    field_value = field_value.strip().lower()
    ocr_text_lower = ocr_text.lower()
    if field_value in ocr_text_lower:
        return True
    ratio = SequenceMatcher(None, field_value, ocr_text_lower).ratio()
    return ratio >= threshold


def verify_with_database(ocr_result: Dict[str, Any]) -> Tuple[Optional[Any], float]:
    """
    Cross-reference OCR text against the student database.
    Returns (best_matching_row, match_score).
    """
    if not os.path.exists(STUDENT_DB_PATH):
        return None, 0.0

    ocr_text = ocr_result["full_text"]
    student_db = pd.read_csv(STUDENT_DB_PATH)
    best_match = None
    best_score = 0.0

    for _, row in student_db.iterrows():
        match_score, total_fields = 0, 0
        for col in student_db.columns:
            value = str(row[col])
            if value.strip() == "":
                continue
            total_fields += 1
            if text_contains_field(ocr_text, value):
                match_score += 1
        score_ratio = match_score / total_fields if total_fields > 0 else 0
        if score_ratio > best_score:
            best_score = score_ratio
            best_match = row

    return best_match, best_score


def get_image_hash_verdict(
    actual_file: str, template_file: Optional[str] = None,
    low_thresh: int = 3, high_thresh: int = 6
) -> Tuple[str, Optional[int]]:
    """
    Compare perceptual hash of uploaded certificate against the template.
    Returns (verdict_string, hash_distance).
    """
    template = template_file or TEMPLATE_PATH
    try:
        if not os.path.exists(template):
            return "Template file not found", None

        actual_hash = imagehash.phash(Image.open(actual_file))
        template_hash = imagehash.phash(Image.open(template))
        distance = actual_hash - template_hash

        if distance <= low_thresh:
            verdict = "Original Structure (Authentic)"
        elif distance <= high_thresh:
            verdict = "Suspicious Structure — Needs Manual Check"
        else:
            verdict = "Fake / Tampered Structure"

        return verdict, int(distance)
    except Exception as e:
        return f"Hashing error: {e}", None
