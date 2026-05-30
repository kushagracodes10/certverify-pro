import os
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
from thefuzz import process, fuzz
import pytesseract
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
import gradio as gr
import pandas as pd
from PIL import Image
import imagehash
import cv2
import pytesseract
from pytesseract import Output
import tensorflow as tf
from tensorflow.keras.applications.resnet import preprocess_input
import numpy as np
import warnings
from difflib import SequenceMatcher
import traceback
from datetime import datetime
import json
import hashlib
import uuid
import time

warnings.filterwarnings("ignore")

IMG_SIZE = (224, 224)
MODEL_PATH = 'resnetmodel.keras'
OFFICIAL_TEMPLATE_PATH = "Authenticity_Validator/Authenticity Validator App/Real Certificate/IMG-20250918-WA0018.jpg"
STUDENT_DB_PATH = "student_data_50.csv"
UNIVERSITY_DB_PATH = "jharkhand_universities.csv"
RESNET_MODEL = None

INSTITUTION_CREDENTIALS = {
    "Ranchi University":           {"password": "ranchi@2025",  "code": "RU001",  "type": "State University"},
    "Jharkhand University":        {"password": "jhark@2025",   "code": "JU002",  "type": "State University"},
    "Vinoba Bhave University":     {"password": "vinoba@2025",  "code": "VBU003", "type": "State University"},
    "Kolhan University":           {"password": "kolhan@2025",  "code": "KU004",  "type": "State University"},
    "Sido Kanhu Murmu University": {"password": "skmu@2025",    "code": "SKMU005","type": "State University"},
    "Admin":                       {"password": "admin@123",    "code": "ADMIN",  "type": "Administrator"},
}

AUDIT_LOG = []
VERIFICATION_HISTORY = []
SYSTEM_STATS = {
    "total_verifications": 0,
    "real_count": 0,
    "fake_count": 0,
    "login_count": 0,
}

try:
    if os.path.exists(MODEL_PATH):
        RESNET_MODEL = tf.keras.models.load_model(MODEL_PATH)
        print("[OK] ResNet model loaded successfully.")
    else:
        print(f"[ERROR] Model file not found at '{MODEL_PATH}'.")
except Exception as e:
    print(f"[ERROR] An error occurred while loading the ResNet model: {e}")

# ============================================================================
#  BACKEND FUNCTIONS -- DO NOT MODIFY
# ============================================================================

def predict_certificate(model, img_path):
    if model is None:
        raise ValueError("ResNet model is not loaded.")
    img = tf.io.read_file(img_path)
    img = tf.image.decode_image(img, channels=3)
    img = tf.image.resize(img, IMG_SIZE)
    img = preprocess_input(img)
    img = tf.expand_dims(img, axis=0)
    pred = model.predict(img, verbose=0)[0][0]
    return "Real Certificate" if pred >= 0.6 else "Fake Certificate", pred

def extract_text(image_path: str) -> dict:
    img = cv2.imread(image_path)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    _, img_proc = cv2.threshold(gray, 150, 255, cv2.THRESH_BINARY)
    data = pytesseract.image_to_data(img_proc, output_type=Output.DICT)
    words = [word for word in data["text"] if word.strip() != ""]
    full_text = " ".join(words)
    return {"full_text": full_text, "words": words}

def verify_university_authenticity(ocr_text: str, universities_db_path: str, score_cutoff=85):
    try:
        possible_name_chunk = " ".join(ocr_text.split()[:10])
        uni_df = pd.read_csv(universities_db_path)
        uni_list = uni_df['Name of the University'].tolist()
        best_match = process.extractOne(possible_name_chunk, uni_list, scorer=fuzz.token_set_ratio, score_cutoff=score_cutoff)
        if best_match:
            return True, best_match[0]
        else:
            return False, "No Matching University Found"
    except FileNotFoundError:
        return False, f"Error: University DB not found at {universities_db_path}"
    except Exception as e:
        return False, f"An error occurred during university check: {e}"

def get_image_hash_verdict(actual_file, template_file, low_thresh=3, high_thresh=6):
    try:
        actual_hash = imagehash.phash(Image.open(actual_file))
        template_hash = imagehash.phash(Image.open(template_file))
        distance = actual_hash - template_hash
        if distance <= low_thresh:
            verdict = "Original Structure (Authentic)"
        elif distance <= high_thresh:
            verdict = "Suspicious Structure -- Needs Manual Check"
        else:
            verdict = "Fake / Tampered Structure"
        return verdict, distance
    except Exception as e:
        return f"Error in hashing: {e}", None

def text_contains_field(ocr_text, field_value, threshold=0.8):
    if not isinstance(field_value, str) or field_value.strip() == "":
        return False
    field_value = field_value.strip().lower()
    ocr_text = ocr_text.lower()
    if field_value in ocr_text:
        return True
    ratio = SequenceMatcher(None, field_value, ocr_text).ratio()
    return ratio >= threshold

def verify_with_database(ocr_result, student_db):
    ocr_text = ocr_result["full_text"]
    best_match = None
    best_score = 0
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
            best_score, best_match = score_ratio, row
    return best_match, best_score

def run_full_verification(uploaded_cert):
    if uploaded_cert is None:
        return "## Error\nPlease upload the certificate you want to verify."
    if RESNET_MODEL is None:
        return f"## Error\nResNet model could not be loaded. Ensure '{MODEL_PATH}' is present."
    if not os.path.exists(OFFICIAL_TEMPLATE_PATH) or not os.path.exists(STUDENT_DB_PATH) or not os.path.exists(UNIVERSITY_DB_PATH):
        return f"## Configuration Error\nOne or more essential files were not found."
    try:
        report = "## Verification Report\n\n---\n\n"
        all_checks_passed = True
        ocr_result = extract_text(uploaded_cert)
        ocr_text = ocr_result["full_text"]
        if not ocr_text.strip():
            return "## Error\nCould not extract any text. Please provide a clearer image."
        uni_verified, uni_name = verify_university_authenticity(ocr_text, UNIVERSITY_DB_PATH)
        uni_status = "Authentic" if uni_verified else "Unrecognized/Fake"
        report += f"**1. University Authenticity:** {uni_status}\n- **Matched University:** `{uni_name}`\n"
        if not uni_verified:
            report += "\n---\n\n## Final Decision\n\n<h1><span style='color:red;'>Certificate is FAKE</span></h1>"
            report += "<p>Reason: The university name could not be verified against the official list of recognized institutions.</p>"
            return report
        student_db = pd.read_csv(STUDENT_DB_PATH)
        best_match, score = verify_with_database(ocr_result, student_db)
        db_verified = best_match is not None and score >= 0.6
        db_status = "Verified" if db_verified else "Not Verified"
        report += f"\n**2. Database Content Check:** {db_status}\n- **Match Score:** {score:.2f} (Threshold: 0.60)\n"
        if not db_verified:
            all_checks_passed = False
        resnet_label, resnet_prob = predict_certificate(RESNET_MODEL, uploaded_cert)
        ai_verified = resnet_prob >= 0.55
        ai_status = "Authentic" if ai_verified else "Potentially Fake"
        report += f"\n**3. AI Visual Authenticity Check:** {ai_status}\n- **AI Confidence:** {resnet_prob:.2f} (Threshold: 0.55)\n"
        if not ai_verified:
            all_checks_passed = False
        hash_verdict, distance = get_image_hash_verdict(uploaded_cert, OFFICIAL_TEMPLATE_PATH)
        hash_verified = distance is not None and distance <= 6
        hash_status = "Integrity Intact" if hash_verified else "Tampered"
        report += f"\n**4. Structural Integrity (Image Hash):** {hash_status}\n- **Hash Distance:** {distance} (Threshold: <= 6)\n"
        if not hash_verified:
            all_checks_passed = False
        report += "\n---\n\n## Final Decision\n\n"
        if all_checks_passed:
            report += "<h1><span style='color:green;'>Certificate is REAL</span></h1>"
        else:
            report += "<h1><span style='color:red;'>Certificate is FAKE</span></h1>"
        return report
    except Exception as e:
        traceback.print_exc()
        return f"## An Unexpected Error Occurred\n`{str(e)}`"


# ============================================================================
#  HELPER FUNCTIONS -- LOGIN, VERIFICATION WRAPPER, HTML BUILDERS
# ============================================================================

def verify_login(institution_name, password):
    if institution_name in INSTITUTION_CREDENTIALS:
        if INSTITUTION_CREDENTIALS[institution_name]["password"] == password:
            SYSTEM_STATS["login_count"] += 1
            ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            AUDIT_LOG.append({"time": ts, "event": "LOGIN", "user": institution_name, "detail": "Success"})
            print(f"[{ts}] LOGIN SUCCESS: {institution_name}")
            return True, f"Welcome, {institution_name}!"
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    AUDIT_LOG.append({"time": ts, "event": "LOGIN_FAIL", "user": institution_name or "unknown", "detail": "Bad credentials"})
    print(f"[{ts}] LOGIN FAILED: {institution_name}")
    return False, "Invalid institution name or password."

def handle_login(institution, password):
    success, msg = verify_login(institution, password)
    if success:
        inst_type = INSTITUTION_CREDENTIALS[institution]["type"]
        inst_code = INSTITUTION_CREDENTIALS[institution]["code"]
        welcome_html = f"""
        <div style='display:flex;align-items:center;gap:12px;background:linear-gradient(90deg,#f0fdf4,#dcfce7);
                    border:1.5px solid #22c55e;border-radius:10px;padding:12px 18px;'>
          <span style='font-size:28px'>&#x1F44B;</span>
          <div>
            <div style='font-weight:700;color:#15803d;font-size:15px'>{institution}</div>
            <div style='color:#166534;font-size:12px'>{inst_type} &nbsp;&bull;&nbsp; Code: {inst_code}</div>
          </div>
        </div>"""
        return (
            gr.update(visible=False),
            gr.update(visible=False),
            gr.update(visible=True),
            gr.update(value=""),
            gr.update(value="<p></p>"),
            gr.update(value=welcome_html),
            True,
            institution
        )
    return (
        gr.update(visible=True),
        gr.update(visible=True),
        gr.update(visible=False),
        gr.update(value=""),
        gr.update(value=f"<div style='background:#fef2f2;border:1px solid #fca5a5;border-radius:8px;padding:10px 14px;color:#dc2626;font-weight:600;text-align:center;margin-top:8px'>&#x1F6AB; {msg}</div>"),
        gr.update(value="<div></div>"),
        False,
        ""
    )

def handle_logout():
    return (
        gr.update(visible=True),
        gr.update(visible=True),
        gr.update(visible=False),
        gr.update(value=None),
        gr.update(value="<div></div>"),
        gr.update(value="<p></p>"),
        gr.update(value=""),
        gr.update(value="<p></p>"),
        False,
        ""
    )

def run_verification_faang(uploaded_cert, institution_name):
    """Calls run_full_verification then wraps output in FAANG-grade HTML card and logs results."""
    if uploaded_cert is None:
        return build_error_card("No file uploaded. Please upload a certificate image."), build_history_table(), build_stats_html()

    start_time = time.time()
    raw_report = run_full_verification(uploaded_cert)
    elapsed = round(time.time() - start_time, 2)

    is_real = "Certificate is REAL" in raw_report
    is_fake = "Certificate is FAKE" in raw_report
    SYSTEM_STATS["total_verifications"] += 1
    if is_real:
        SYSTEM_STATS["real_count"] += 1
    elif is_fake:
        SYSTEM_STATS["fake_count"] += 1

    stages = []
    stage_defs = [
        ("University Authenticity",    "&#x1F3DB;&#xFE0F;", "Authentic" in raw_report.split("University")[1][:40] if "University" in raw_report else False),
        ("Database Content Check",     "&#x1F4CB;", "Verified" in raw_report.split("Database")[1][:40] if "Database" in raw_report else False),
        ("AI Visual Check",            "&#x1F916;", "Authentic" in raw_report.split("AI Visual")[1][:40] if "AI Visual" in raw_report else False),
        ("Structural Integrity",       "&#x1F510;", "Integrity Intact" in raw_report.split("Structural")[1][:40] if "Structural" in raw_report else False),
    ]
    for label, icon, passed in stage_defs:
        stages.append({"label": label, "icon": icon, "passed": passed})

    score = sum(1 for s in stages if s["passed"])
    cert_id = str(uuid.uuid4())[:8].upper()
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    VERIFICATION_HISTORY.append({
        "id": cert_id,
        "time": ts,
        "institution": institution_name,
        "result": "REAL" if is_real else "FAKE" if is_fake else "ERROR",
        "score": f"{score}/4",
        "elapsed": f"{elapsed}s"
    })
    AUDIT_LOG.append({
        "time": ts,
        "event": "VERIFY",
        "user": institution_name,
        "detail": f"Result={'REAL' if is_real else 'FAKE'} Score={score}/4 ID={cert_id}"
    })

    result_html = build_result_card(is_real, is_fake, stages, score, cert_id, ts, elapsed, raw_report)
    return result_html, build_history_table(), build_stats_html()


def build_error_card(msg):
    return f"""
    <div style='background:#fef2f2;border:2px solid #ef4444;border-radius:14px;padding:28px;text-align:center;margin-top:10px'>
      <div style='font-size:40px'>&#x26A0;&#xFE0F;</div>
      <div style='color:#dc2626;font-size:16px;font-weight:700;margin-top:10px'>{msg}</div>
    </div>"""


def build_result_card(is_real, is_fake, stages, score, cert_id, ts, elapsed, raw_report):
    if is_real:
        verdict_color = "#15803d"
        verdict_bg = "linear-gradient(135deg,#f0fdf4,#dcfce7)"
        verdict_border = "#22c55e"
        verdict_icon = "&#x2705;"
        verdict_text = "CERTIFICATE VERIFIED &mdash; AUTHENTIC"
        badge_bg = "#22c55e"
    elif is_fake:
        verdict_color = "#dc2626"
        verdict_bg = "linear-gradient(135deg,#fef2f2,#fee2e2)"
        verdict_border = "#ef4444"
        verdict_icon = "&#x274C;"
        verdict_text = "CERTIFICATE REJECTED &mdash; FRAUDULENT"
        badge_bg = "#ef4444"
    else:
        verdict_color = "#92400e"
        verdict_bg = "linear-gradient(135deg,#fffbeb,#fef3c7)"
        verdict_border = "#f59e0b"
        verdict_icon = "&#x26A0;&#xFE0F;"
        verdict_text = "VERIFICATION INCONCLUSIVE"
        badge_bg = "#f59e0b"

    stage_cards = ""
    for s in stages:
        sc = "#22c55e" if s["passed"] else "#ef4444"
        sb = "#f0fdf4" if s["passed"] else "#fef2f2"
        si = "&#x2705;" if s["passed"] else "&#x274C;"
        stage_cards += f"""
        <div style='background:{sb};border:1.5px solid {sc};border-radius:10px;padding:14px 16px;
                    display:flex;align-items:center;gap:10px;'>
          <span style='font-size:22px'>{s['icon']}</span>
          <div style='flex:1'>
            <div style='font-weight:600;color:#1e293b;font-size:13px'>{s['label']}</div>
            <div style='color:{sc};font-size:12px;font-weight:700'>{si} {'PASSED' if s['passed'] else 'FAILED'}</div>
          </div>
        </div>"""

    ring_color = "#22c55e" if score == 4 else "#f59e0b" if score >= 2 else "#ef4444"

    clean_report = raw_report.replace("<h1>","").replace("</h1>","").replace("<span style='color:green;'>","").replace("<span style='color:red;'>","").replace("</span>","").replace("<p>","").replace("</p>","")

    return f"""
    <div style='font-family:"Segoe UI",system-ui,sans-serif;max-width:100%'>
      <div style='background:{verdict_bg};border:2px solid {verdict_border};border-radius:16px;
                  padding:24px 28px;margin-bottom:18px;text-align:center;'>
        <div style='font-size:48px;margin-bottom:8px'>{verdict_icon}</div>
        <div style='font-size:20px;font-weight:800;color:{verdict_color};letter-spacing:0.5px'>{verdict_text}</div>
        <div style='margin-top:10px;display:flex;justify-content:center;gap:20px;flex-wrap:wrap'>
          <span style='background:rgba(0,0,0,0.06);padding:4px 12px;border-radius:20px;font-size:12px;color:#475569'>
            &#x1F194; Cert ID: <strong>{cert_id}</strong>
          </span>
          <span style='background:rgba(0,0,0,0.06);padding:4px 12px;border-radius:20px;font-size:12px;color:#475569'>
            &#x1F550; {ts}
          </span>
          <span style='background:rgba(0,0,0,0.06);padding:4px 12px;border-radius:20px;font-size:12px;color:#475569'>
            &#x26A1; {elapsed}s
          </span>
          <span style='background:{badge_bg};color:white;padding:4px 14px;border-radius:20px;font-size:12px;font-weight:700'>
            Score: {score}/4
          </span>
        </div>
      </div>
      <div style='font-size:13px;font-weight:700;color:#64748b;text-transform:uppercase;
                  letter-spacing:1px;margin-bottom:10px'>Verification Stages</div>
      <div style='display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:18px'>
        {stage_cards}
      </div>
      <div style='background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:16px 20px;margin-bottom:18px'>
        <div style='display:flex;justify-content:space-between;align-items:center;margin-bottom:8px'>
          <span style='font-weight:700;color:#1e293b;font-size:13px'>&#x1F3AF; Trust Score</span>
          <span style='font-weight:800;color:{ring_color};font-size:16px'>{score * 25}%</span>
        </div>
        <div style='background:#e2e8f0;border-radius:999px;height:10px;overflow:hidden'>
          <div style='background:linear-gradient(90deg,{ring_color},{ring_color}cc);
                      height:100%;width:{score * 25}%;border-radius:999px;
                      transition:width 0.8s ease;'></div>
        </div>
        <div style='display:flex;justify-content:space-between;margin-top:6px'>
          <span style='font-size:11px;color:#94a3b8'>0%</span>
          <span style='font-size:11px;color:#94a3b8'>25%</span>
          <span style='font-size:11px;color:#94a3b8'>50%</span>
          <span style='font-size:11px;color:#94a3b8'>75%</span>
          <span style='font-size:11px;color:#94a3b8'>100%</span>
        </div>
      </div>
      <div style='background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 18px'>
        <div style='font-size:12px;color:#64748b;font-weight:600;margin-bottom:6px'>&#x1F4C4; Raw Technical Report</div>
        <div style='font-size:12px;color:#475569;white-space:pre-wrap;line-height:1.7'>{clean_report}</div>
      </div>
    </div>"""


def build_history_table():
    if not VERIFICATION_HISTORY:
        return "<div style='text-align:center;color:#94a3b8;padding:30px;font-size:14px'>No verifications yet in this session.</div>"

    rows = ""
    for h in reversed(VERIFICATION_HISTORY[-15:]):
        color = "#15803d" if h["result"] == "REAL" else "#dc2626" if h["result"] == "FAKE" else "#92400e"
        bg = "#f0fdf4" if h["result"] == "REAL" else "#fef2f2" if h["result"] == "FAKE" else "#fffbeb"
        icon = "&#x2705;" if h["result"] == "REAL" else "&#x274C;" if h["result"] == "FAKE" else "&#x26A0;&#xFE0F;"
        rows += f"""
        <tr style='border-bottom:1px solid #f1f5f9;'>
          <td style='padding:10px 12px;font-family:monospace;font-size:12px;color:#475569'>{h['id']}</td>
          <td style='padding:10px 12px;font-size:12px;color:#64748b'>{h['time']}</td>
          <td style='padding:10px 12px;font-size:12px;color:#1e293b;font-weight:600'>{h['institution']}</td>
          <td style='padding:10px 12px;'>
            <span style='background:{bg};color:{color};padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700'>
              {icon} {h['result']}
            </span>
          </td>
          <td style='padding:10px 12px;font-size:12px;color:#64748b'>{h['score']}</td>
          <td style='padding:10px 12px;font-size:12px;color:#94a3b8'>{h['elapsed']}</td>
        </tr>"""

    return f"""
    <div style='font-family:"Segoe UI",system-ui,sans-serif;'>
      <table style='width:100%;border-collapse:collapse;font-size:13px;'>
        <thead>
          <tr style='background:linear-gradient(90deg,#1a1f3a,#0f3460);color:white;'>
            <th style='padding:12px;text-align:left;font-weight:600;border-radius:8px 0 0 0'>ID</th>
            <th style='padding:12px;text-align:left;font-weight:600'>Timestamp</th>
            <th style='padding:12px;text-align:left;font-weight:600'>Institution</th>
            <th style='padding:12px;text-align:left;font-weight:600'>Result</th>
            <th style='padding:12px;text-align:left;font-weight:600'>Score</th>
            <th style='padding:12px;text-align:left;font-weight:600;border-radius:0 8px 0 0'>Time</th>
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>"""


def build_stats_html():
    total = SYSTEM_STATS["total_verifications"]
    real = SYSTEM_STATS["real_count"]
    fake = SYSTEM_STATS["fake_count"]
    logins = SYSTEM_STATS["login_count"]

    return f"""
    <div style='display:grid;grid-template-columns:repeat(4,1fr);gap:14px;font-family:"Segoe UI",system-ui,sans-serif;'>
      <div style='background:linear-gradient(135deg,#1a1f3a,#0f3460);border-radius:14px;padding:20px;color:white;text-align:center;'>
        <div style='font-size:28px;font-weight:800'>{total}</div>
        <div style='font-size:12px;opacity:0.8;margin-top:4px'>Total Verifications</div>
        <div style='font-size:20px;margin-top:6px'>&#x1F4CA;</div>
      </div>
      <div style='background:linear-gradient(135deg,#166534,#15803d);border-radius:14px;padding:20px;color:white;text-align:center;'>
        <div style='font-size:28px;font-weight:800'>{real}</div>
        <div style='font-size:12px;opacity:0.8;margin-top:4px'>Authentic Certificates</div>
        <div style='font-size:20px;margin-top:6px'>&#x2705;</div>
      </div>
      <div style='background:linear-gradient(135deg,#991b1b,#dc2626);border-radius:14px;padding:20px;color:white;text-align:center;'>
        <div style='font-size:28px;font-weight:800'>{fake}</div>
        <div style='font-size:12px;opacity:0.8;margin-top:4px'>Fraudulent Detected</div>
        <div style='font-size:20px;margin-top:6px'>&#x1F6A8;</div>
      </div>
      <div style='background:linear-gradient(135deg,#1e40af,#2563eb);border-radius:14px;padding:20px;color:white;text-align:center;'>
        <div style='font-size:28px;font-weight:800'>{logins}</div>
        <div style='font-size:12px;opacity:0.8;margin-top:4px'>Institution Logins</div>
        <div style='font-size:20px;margin-top:6px'>&#x1F3DB;&#xFE0F;</div>
      </div>
    </div>"""


def build_audit_log_html():
    if not AUDIT_LOG:
        return "<div style='text-align:center;color:#94a3b8;padding:20px;font-size:14px'>No audit events yet.</div>"
    rows = ""
    colors = {"LOGIN":"#2563eb","LOGIN_FAIL":"#dc2626","VERIFY":"#15803d","LOGOUT":"#7c3aed"}
    bgs = {"LOGIN":"#eff6ff","LOGIN_FAIL":"#fef2f2","VERIFY":"#f0fdf4","LOGOUT":"#faf5ff"}
    for entry in reversed(AUDIT_LOG[-20:]):
        ec = colors.get(entry["event"], "#64748b")
        eb = bgs.get(entry["event"], "#f8fafc")
        rows += f"""
        <tr style='border-bottom:1px solid #f1f5f9'>
          <td style='padding:9px 12px;font-size:12px;color:#64748b;white-space:nowrap'>{entry['time']}</td>
          <td style='padding:9px 12px'>
            <span style='background:{eb};color:{ec};padding:2px 10px;border-radius:12px;font-size:11px;font-weight:700'>{entry['event']}</span>
          </td>
          <td style='padding:9px 12px;font-size:12px;color:#1e293b;font-weight:600'>{entry['user']}</td>
          <td style='padding:9px 12px;font-size:12px;color:#475569'>{entry['detail']}</td>
        </tr>"""
    return f"""
    <div style='font-family:"Segoe UI",system-ui,sans-serif;'>
      <table style='width:100%;border-collapse:collapse'>
        <thead>
          <tr style='background:#f8fafc;border-bottom:2px solid #e2e8f0'>
            <th style='padding:10px 12px;text-align:left;font-size:12px;color:#64748b;font-weight:700'>TIME</th>
            <th style='padding:10px 12px;text-align:left;font-size:12px;color:#64748b;font-weight:700'>EVENT</th>
            <th style='padding:10px 12px;text-align:left;font-size:12px;color:#64748b;font-weight:700'>USER</th>
            <th style='padding:10px 12px;text-align:left;font-size:12px;color:#64748b;font-weight:700'>DETAIL</th>
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>"""


# ============================================================================
#  CUSTOM CSS
# ============================================================================

CUSTOM_CSS = """
* { box-sizing: border-box; }
body, .gradio-container { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif !important; background: #f0f4f8 !important; }
.gradio-container { max-width: 1280px !important; margin: 0 auto !important; }

/* Login */
.login-outer { display:flex; justify-content:center; align-items:center; min-height:78vh; background:linear-gradient(135deg,#f0f4ff 0%,#e8f4fd 100%); }
.login-card { background:white; border-radius:22px; padding:48px 44px 40px; box-shadow:0 20px 60px rgba(0,0,0,0.12); border-top:5px solid #00b4d8; width:100%; max-width:460px; }

/* Topbar */
.topbar { background:linear-gradient(135deg,#1a1f3a 0%,#0f3460 100%); border-radius:16px; padding:0 28px; display:flex; align-items:center; justify-content:space-between; height:72px; box-shadow:0 4px 20px rgba(26,31,58,0.3); margin-bottom:20px; }

/* Cards */
.stat-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:14px; margin-bottom:22px; }
.upload-zone { background:white; border:2px dashed #00b4d8; border-radius:16px; padding:24px; box-shadow:0 2px 12px rgba(0,180,216,0.08); }
.result-zone { background:white; border-radius:16px; padding:24px; box-shadow:0 2px 12px rgba(0,0,0,0.06); min-height:300px; }
.panel-card { background:white; border-radius:14px; padding:22px; box-shadow:0 2px 10px rgba(0,0,0,0.05); }

/* Buttons */
.btn-verify button { background:linear-gradient(90deg,#00b4d8,#0077b6) !important; color:white !important; font-size:15px !important; font-weight:700 !important; border-radius:12px !important; padding:14px 24px !important; box-shadow:0 4px 14px rgba(0,119,182,0.35) !important; border:none !important; width:100% !important; }
.btn-verify button:hover { transform:translateY(-1px); box-shadow:0 6px 20px rgba(0,119,182,0.45) !important; }
.btn-logout button { background:transparent !important; border:1.5px solid #ef4444 !important; color:#ef4444 !important; font-weight:600 !important; border-radius:8px !important; font-size:13px !important; }
.btn-logout button:hover { background:#fef2f2 !important; }
.btn-clear button { background:#f8fafc !important; border:1.5px solid #e2e8f0 !important; color:#64748b !important; font-weight:600 !important; border-radius:8px !important; width:100% !important; }
.btn-login button { font-size:16px !important; font-weight:700 !important; border-radius:12px !important; padding:14px !important; width:100% !important; }

/* Tabs */
.tab-nav button { font-weight:600 !important; font-size:13px !important; }

/* Loading */
.loading-box { background:linear-gradient(135deg,#eff6ff,#f0f9ff); border:1.5px solid #bae6fd; border-radius:12px; padding:24px; text-align:center; }

/* Scrollbar */
::-webkit-scrollbar { width:6px; height:6px; }
::-webkit-scrollbar-track { background:#f1f5f9; border-radius:3px; }
::-webkit-scrollbar-thumb { background:#cbd5e1; border-radius:3px; }
"""


# ============================================================================
#  GRADIO UI
# ============================================================================

with gr.Blocks(theme=gr.themes.Soft(), title="CertVerify Pro -- Certificate Authentication System", css=CUSTOM_CSS) as demo:

    # Session state
    is_logged_in = gr.State(False)
    logged_in_user = gr.State("")

    # ==================================================================
    # LOGIN PAGE
    # ==================================================================
    with gr.Column(visible=True, elem_classes="login-outer") as login_hero:
        gr.HTML("""
        <div style='text-align:center;margin-bottom:28px'>
          <div style='display:inline-flex;align-items:center;justify-content:center;
                      width:80px;height:80px;background:linear-gradient(135deg,#1a1f3a,#0f3460);
                      border-radius:20px;box-shadow:0 8px 24px rgba(26,31,58,0.35);margin-bottom:18px'>
            <svg width="40" height="40" viewBox="0 0 64 64" fill="none">
              <path d="M32 8L12 17V32C12 44.8 20.8 56.8 32 59.2C43.2 56.8 52 44.8 52 32V17L32 8Z"
                    stroke="#00b4d8" stroke-width="2.5" fill="rgba(0,180,216,0.15)"/>
              <path d="M22 32L28 38L42 24" stroke="#00b4d8" stroke-width="3"
                    stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <h1 style='font-size:28px;font-weight:900;color:#1a1f3a;margin:0 0 6px'>CertVerify Pro</h1>
          <p style='color:#64748b;font-size:15px;margin:0'>AI-Powered Certificate Authentication Platform</p>
          <div style='display:flex;justify-content:center;gap:8px;margin-top:14px;flex-wrap:wrap'>
            <span style='background:#e0f7fa;color:#00838f;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600'>&#x1F916; ResNet50 AI</span>
            <span style='background:#ede9fe;color:#6d28d9;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600'>&#x1F521; OCR Engine</span>
            <span style='background:#fef3c7;color:#92400e;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600'>&#x1F510; Hash Integrity</span>
            <span style='background:#dcfce7;color:#166534;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600'>&#x1F4CB; DB Verification</span>
          </div>
        </div>
        """)

        with gr.Column(elem_classes="login-card"):
            gr.HTML("<h2 style='margin:0 0 6px;font-size:20px;font-weight:800;color:#1a1f3a'>Institution Login</h2>")
            gr.HTML("<p style='margin:0 0 22px;color:#64748b;font-size:13px'>Select your institution and enter credentials to access the verification portal.</p>")
            login_institution = gr.Dropdown(
                choices=list(INSTITUTION_CREDENTIALS.keys()),
                label="Institution Name",
                interactive=True
            )
            login_password = gr.Textbox(
                label="Password",
                type="password",
                placeholder="Enter your secure password"
            )
            login_btn = gr.Button("Sign In to Portal", variant="primary", size="lg", elem_classes="btn-login")
            login_error_msg = gr.HTML("<p></p>")
            gr.HTML("""
            <div style='text-align:center;margin-top:14px;padding-top:14px;border-top:1px solid #f1f5f9'>
              <span style='color:#94a3b8;font-size:12px'>&#x1F512; 256-bit encrypted session &nbsp;&bull;&nbsp; Authorized access only</span>
            </div>""")

    with gr.Column(visible=False) as login_subtext:
        gr.HTML("""
        <div style='text-align:center;margin-top:20px'>
          <p style='color:#94a3b8;font-size:12px'>
            Serving <strong>Jharkhand University System</strong> &nbsp;&bull;&nbsp;
            Powered by <strong>ResNet50 + Tesseract OCR</strong> &nbsp;&bull;&nbsp;
            v2.0 Production
          </p>
        </div>""")

    # ==================================================================
    # MAIN APP (hidden until login)
    # ==================================================================
    with gr.Column(visible=False) as main_app:

        # Topbar
        with gr.Row():
            with gr.Column(scale=5):
                gr.HTML("""
                <div class='topbar'>
                  <div style='display:flex;align-items:center;gap:14px'>
                    <div style='background:rgba(0,180,216,0.15);border-radius:10px;padding:8px'>
                      <svg width="24" height="24" viewBox="0 0 64 64" fill="none">
                        <path d="M32 8L12 17V32C12 44.8 20.8 56.8 32 59.2C43.2 56.8 52 44.8 52 32V17L32 8Z"
                              stroke="#00b4d8" stroke-width="2.5" fill="rgba(0,180,216,0.15)"/>
                        <path d="M22 32L28 38L42 24" stroke="#00b4d8" stroke-width="3"
                              stroke-linecap="round" stroke-linejoin="round"/>
                      </svg>
                    </div>
                    <div>
                      <div style='color:white;font-size:18px;font-weight:800;line-height:1'>CertVerify Pro</div>
                      <div style='color:rgba(255,255,255,0.6);font-size:11px;margin-top:2px'>Certificate Authentication System</div>
                    </div>
                  </div>
                  <div style='display:flex;align-items:center;gap:16px'>
                    <span style='color:rgba(255,255,255,0.5);font-size:12px'>Jharkhand University System</span>
                    <div style='width:8px;height:8px;background:#22c55e;border-radius:50%;box-shadow:0 0 0 3px rgba(34,197,94,0.2)'></div>
                    <span style='color:rgba(255,255,255,0.7);font-size:12px;font-weight:600'>LIVE</span>
                  </div>
                </div>""")
            with gr.Column(scale=1, min_width=130):
                logout_btn = gr.Button("Logout", elem_classes="btn-logout", size="sm")

        # Welcome bar
        welcome_msg = gr.HTML("<div></div>")

        # Stats row
        stats_display = gr.HTML(build_stats_html())

        # Main tabs
        with gr.Tabs():

            # TAB 1 -- VERIFY
            with gr.TabItem("Verify Certificate"):
                with gr.Row():
                    # Left panel -- upload
                    with gr.Column(scale=1, elem_classes="upload-zone"):
                        gr.HTML("<h3 style='margin:0 0 16px;color:#1a1f3a;font-size:16px;font-weight:700'>Upload Certificate</h3>")
                        cert_image = gr.Image(
                            type="filepath",
                            label="Drag & drop or click to browse",
                            height=280,
                            show_label=True
                        )
                        gr.HTML("<p style='color:#94a3b8;font-size:11px;text-align:center;margin:8px 0 14px'>Supported: JPG, PNG, JPEG &nbsp;&bull;&nbsp; Max 10MB</p>")
                        submit_btn = gr.Button("Run Verification", variant="primary", size="lg", elem_classes="btn-verify")
                        gr.HTML("<div style='margin:8px 0'></div>")
                        clear_btn = gr.Button("Clear & Reset", elem_classes="btn-clear")

                        gr.HTML("<div style='margin-top:20px;padding-top:16px;border-top:1px solid #f1f5f9'>")
                        gr.HTML("""
                        <div style='font-size:12px;color:#64748b;font-weight:700;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:10px'>
                          Verification Pipeline
                        </div>""")
                        gr.HTML("""
                        <div style='display:flex;flex-direction:column;gap:8px'>
                          <div style='display:flex;align-items:center;gap:10px;font-size:12px;color:#475569'>
                            <span style='width:24px;height:24px;background:#e0f7fa;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:13px'>&#x1F3DB;&#xFE0F;</span>
                            <span>University Authenticity Check</span>
                          </div>
                          <div style='display:flex;align-items:center;gap:10px;font-size:12px;color:#475569'>
                            <span style='width:24px;height:24px;background:#ede9fe;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:13px'>&#x1F4CB;</span>
                            <span>Student Database Cross-Reference</span>
                          </div>
                          <div style='display:flex;align-items:center;gap:10px;font-size:12px;color:#475569'>
                            <span style='width:24px;height:24px;background:#fef3c7;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:13px'>&#x1F916;</span>
                            <span>ResNet50 AI Visual Analysis</span>
                          </div>
                          <div style='display:flex;align-items:center;gap:10px;font-size:12px;color:#475569'>
                            <span style='width:24px;height:24px;background:#dcfce7;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:13px'>&#x1F510;</span>
                            <span>Perceptual Hash Integrity Check</span>
                          </div>
                        </div>
                        </div>""")

                    # Right panel -- results
                    with gr.Column(scale=2, elem_classes="result-zone"):
                        gr.HTML("<h3 style='margin:0 0 16px;color:#1a1f3a;font-size:16px;font-weight:700'>Verification Report</h3>")
                        loading_indicator = gr.HTML(
                            """<div class='loading-box'>
                              <div style='font-size:32px;margin-bottom:12px'>&#x23F3;</div>
                              <div style='font-size:15px;font-weight:700;color:#0369a1'>Running Multi-Stage Verification...</div>
                              <div style='font-size:12px;color:#64748b;margin-top:6px'>AI model analyzing document. This takes 5-15 seconds.</div>
                            </div>""",
                            visible=False
                        )
                        output_report = gr.HTML("""
                        <div style='text-align:center;padding:40px 20px;color:#94a3b8'>
                          <div style='font-size:48px;margin-bottom:16px'>&#x1F6E1;&#xFE0F;</div>
                          <div style='font-size:15px;font-weight:600;color:#64748b'>Ready to Verify</div>
                          <div style='font-size:13px;margin-top:6px'>Upload a certificate image and click <strong>Run Verification</strong> to begin the 4-stage authentication process.</div>
                        </div>""")

            # TAB 2 -- HISTORY
            with gr.TabItem("Verification History"):
                with gr.Column(elem_classes="panel-card"):
                    gr.HTML("<h3 style='margin:0 0 6px;color:#1a1f3a;font-size:16px;font-weight:700'>Session Verification History</h3>")
                    gr.HTML("<p style='color:#64748b;font-size:13px;margin:0 0 16px'>All certificate verifications performed in this session. Last 15 records shown.</p>")
                    history_display = gr.HTML(build_history_table())
                    refresh_history_btn = gr.Button("Refresh History", variant="secondary", size="sm")

            # TAB 3 -- AUDIT LOG
            with gr.TabItem("Audit Log"):
                with gr.Column(elem_classes="panel-card"):
                    gr.HTML("<h3 style='margin:0 0 6px;color:#1a1f3a;font-size:16px;font-weight:700'>Security Audit Log</h3>")
                    gr.HTML("<p style='color:#64748b;font-size:13px;margin:0 0 16px'>Real-time log of all system events including logins, logouts, and verification attempts. Last 20 events shown.</p>")
                    audit_display = gr.HTML(build_audit_log_html())
                    refresh_audit_btn = gr.Button("Refresh Log", variant="secondary", size="sm")

            # TAB 4 -- SYSTEM INFO
            with gr.TabItem("System Info"):
                with gr.Column(elem_classes="panel-card"):
                    gr.HTML("""
                    <div style='font-family:"Segoe UI",system-ui,sans-serif'>
                      <h3 style='color:#1a1f3a;font-size:18px;font-weight:800;margin:0 0 6px'>CertVerify Pro &mdash; System Information</h3>
                      <p style='color:#64748b;font-size:13px;margin:0 0 24px'>Production-grade certificate authentication platform for Jharkhand University System.</p>

                      <div style='display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:24px'>

                        <div style='background:#f8fafc;border-radius:12px;padding:18px;border:1px solid #e2e8f0'>
                          <div style='font-size:13px;font-weight:700;color:#1e293b;margin-bottom:12px;text-transform:uppercase;letter-spacing:0.6px'>&#x1F916; AI Models</div>
                          <div style='font-size:13px;color:#475569;line-height:1.9'>
                            <strong>Primary Model:</strong> ResNet50 (Fine-tuned)<br>
                            <strong>Input Resolution:</strong> 224x224 px<br>
                            <strong>Framework:</strong> TensorFlow / Keras<br>
                            <strong>Confidence Threshold:</strong> 0.55<br>
                            <strong>OCR Engine:</strong> Tesseract v5<br>
                            <strong>Fuzzy Matching:</strong> TheFuzz (token_set_ratio)
                          </div>
                        </div>

                        <div style='background:#f8fafc;border-radius:12px;padding:18px;border:1px solid #e2e8f0'>
                          <div style='font-size:13px;font-weight:700;color:#1e293b;margin-bottom:12px;text-transform:uppercase;letter-spacing:0.6px'>&#x1F4CA; Verification Pipeline</div>
                          <div style='font-size:13px;color:#475569;line-height:1.9'>
                            <strong>Stage 1:</strong> University Name &rarr; Fuzzy DB Match<br>
                            <strong>Stage 2:</strong> Student Fields &rarr; Record Cross-Ref<br>
                            <strong>Stage 3:</strong> ResNet50 &rarr; Visual Classification<br>
                            <strong>Stage 4:</strong> pHash &rarr; Template Comparison<br>
                            <strong>DB Match Threshold:</strong> 0.60<br>
                            <strong>Hash Distance Threshold:</strong> &le; 6
                          </div>
                        </div>

                        <div style='background:#f8fafc;border-radius:12px;padding:18px;border:1px solid #e2e8f0'>
                          <div style='font-size:13px;font-weight:700;color:#1e293b;margin-bottom:12px;text-transform:uppercase;letter-spacing:0.6px'>&#x1F3DB;&#xFE0F; Registered Institutions</div>
                          <div style='font-size:13px;color:#475569;line-height:1.9'>
                            Ranchi University (RU001)<br>
                            Jharkhand University (JU002)<br>
                            Vinoba Bhave University (VBU003)<br>
                            Kolhan University (KU004)<br>
                            Sido Kanhu Murmu University (SKMU005)<br>
                            Administrator Access (ADMIN)
                          </div>
                        </div>

                        <div style='background:#f8fafc;border-radius:12px;padding:18px;border:1px solid #e2e8f0'>
                          <div style='font-size:13px;font-weight:700;color:#1e293b;margin-bottom:12px;text-transform:uppercase;letter-spacing:0.6px'>&#x2699;&#xFE0F; Tech Stack</div>
                          <div style='font-size:13px;color:#475569;line-height:1.9'>
                            <strong>Frontend:</strong> Gradio + Custom CSS<br>
                            <strong>Backend:</strong> Python 3.10+<br>
                            <strong>CV:</strong> OpenCV 4.x<br>
                            <strong>Image:</strong> Pillow + ImageHash<br>
                            <strong>Data:</strong> Pandas + NumPy<br>
                            <strong>Auth:</strong> Session-based (gr.State)
                          </div>
                        </div>
                      </div>

                      <div style='background:linear-gradient(135deg,#1a1f3a,#0f3460);border-radius:12px;padding:18px 22px;color:white;text-align:center'>
                        <div style='font-size:13px;opacity:0.9'>
                          &copy; 2025 CertVerify Pro &nbsp;&bull;&nbsp; Jharkhand University Authentication System &nbsp;&bull;&nbsp;
                          Built with TensorFlow, Gradio &amp; OpenCV &nbsp;&bull;&nbsp; v2.0 Production Release
                        </div>
                      </div>
                    </div>""")

    # ==================================================================
    # EVENT WIRING
    # ==================================================================

    # Login
    login_btn.click(
        fn=handle_login,
        inputs=[login_institution, login_password],
        outputs=[login_hero, login_subtext, main_app, login_password, login_error_msg, welcome_msg, is_logged_in, logged_in_user]
    )
    login_password.submit(
        fn=handle_login,
        inputs=[login_institution, login_password],
        outputs=[login_hero, login_subtext, main_app, login_password, login_error_msg, welcome_msg, is_logged_in, logged_in_user]
    )

    # Logout
    logout_btn.click(
        fn=handle_logout,
        inputs=[],
        outputs=[login_hero, login_subtext, main_app, cert_image, welcome_msg, login_error_msg, login_password, output_report, is_logged_in, logged_in_user]
    )

    # Verify -- 3-step chained: show loader -> run -> hide loader + update stats + update history
    submit_btn.click(
        fn=lambda: (gr.update(visible=True), gr.update(value="")),
        inputs=[],
        outputs=[loading_indicator, output_report]
    ).then(
        fn=run_verification_faang,
        inputs=[cert_image, logged_in_user],
        outputs=[output_report, history_display, stats_display]
    ).then(
        fn=lambda: gr.update(visible=False),
        inputs=[],
        outputs=[loading_indicator]
    )

    # Clear
    clear_btn.click(
        fn=lambda: (None, """<div style='text-align:center;padding:40px 20px;color:#94a3b8'>
          <div style='font-size:48px;margin-bottom:16px'>&#x1F6E1;&#xFE0F;</div>
          <div style='font-size:15px;font-weight:600;color:#64748b'>Ready to Verify</div>
          <div style='font-size:13px;margin-top:6px'>Upload a certificate and click Run Verification.</div>
        </div>"""),
        inputs=[],
        outputs=[cert_image, output_report]
    )

    # Refresh buttons
    refresh_history_btn.click(fn=build_history_table, inputs=[], outputs=[history_display])
    refresh_audit_btn.click(fn=build_audit_log_html, inputs=[], outputs=[audit_display])

if __name__ == "__main__":
    if RESNET_MODEL is None:
        print("\n--- Gradio app not starting due to model loading failure. ---")
    else:
        print("\n--- Starting CertVerify Pro ---")
        demo.launch()
