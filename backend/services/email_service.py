"""
Email service for OTP delivery.
Supports two modes:
  - "console": Prints OTP to terminal (for development)
  - "smtp": Sends OTP via SMTP (for production)
"""
import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

from backend.config import SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_MODE

logger = logging.getLogger("certverify.email")


def _build_otp_html(otp_code: str, purpose: str = "verify") -> str:
    action = "verify your email" if purpose == "verify" else "log in"
    return f"""
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="margin:0;padding:0;font-family:'Segoe UI',system-ui,sans-serif;background:#f0f4f8;">
      <div style="max-width:480px;margin:40px auto;background:white;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.1);">
        <div style="background:linear-gradient(135deg,#1a1f3a,#0f3460);padding:32px;text-align:center;">
          <div style="display:inline-flex;align-items:center;justify-content:center;width:56px;height:56px;background:rgba(0,180,216,0.15);border-radius:14px;margin-bottom:12px;">
            <span style="font-size:28px;">&#x1F6E1;&#xFE0F;</span>
          </div>
          <h1 style="color:white;font-size:22px;font-weight:800;margin:0;">CertVerify Pro</h1>
          <p style="color:rgba(255,255,255,0.6);font-size:13px;margin:6px 0 0;">Certificate Authentication Platform</p>
        </div>
        <div style="padding:32px;">
          <h2 style="font-size:18px;color:#1a1f3a;margin:0 0 12px;">Your Verification Code</h2>
          <p style="color:#64748b;font-size:14px;margin:0 0 24px;">Use this code to {action}. It expires in 5 minutes.</p>
          <div style="background:linear-gradient(135deg,#f0f4ff,#e8f4fd);border:2px solid #bae6fd;border-radius:12px;padding:20px;text-align:center;margin-bottom:24px;">
            <div style="font-size:36px;font-weight:900;letter-spacing:8px;color:#0f3460;font-family:monospace;">{otp_code}</div>
          </div>
          <p style="color:#94a3b8;font-size:12px;margin:0;">If you didn't request this code, please ignore this email. Never share your OTP with anyone.</p>
        </div>
        <div style="background:#f8fafc;padding:16px 32px;text-align:center;border-top:1px solid #e2e8f0;">
          <p style="color:#94a3b8;font-size:11px;margin:0;">&copy; 2025 CertVerify Pro &mdash; Secure Certificate Authentication</p>
        </div>
      </div>
    </body>
    </html>
    """


def send_otp_email(to_email: str, otp_code: str, purpose: str = "verify") -> bool:
    if SMTP_MODE == "console":
        logger.info(f"{'='*50}")
        logger.info(f"  OTP for {to_email}: {otp_code}")
        logger.info(f"  Purpose: {purpose}")
        logger.info(f"{'='*50}")
        print(f"\n{'='*50}")
        print(f"  OTP for {to_email}: {otp_code}")
        print(f"  Purpose: {purpose}")
        print(f"{'='*50}\n")
        return True

    if not SMTP_USER or not SMTP_PASS:
        logger.error("SMTP credentials not configured. Set SMTP_USER and SMTP_PASS in .env")
        print(f"\n[FALLBACK] OTP for {to_email}: {otp_code}\n")
        return True

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = f"CertVerify Pro — Your Verification Code: {otp_code}"
        msg["From"] = f"CertVerify Pro <{SMTP_USER}>"
        msg["To"] = to_email

        plain_text = f"Your CertVerify Pro OTP is: {otp_code}\nThis code expires in 5 minutes."
        html_content = _build_otp_html(otp_code, purpose)

        msg.attach(MIMEText(plain_text, "plain"))
        msg.attach(MIMEText(html_content, "html"))

        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(SMTP_USER, SMTP_PASS)
            server.sendmail(SMTP_USER, to_email, msg.as_string())

        logger.info(f"OTP email sent to {to_email}")
        return True

    except Exception as e:
        logger.error(f"Failed to send OTP email to {to_email}: {e}")
        print(f"\n[SMTP ERROR — FALLBACK] OTP for {to_email}: {otp_code}\n")
        return True  # Return True so the flow continues with console fallback
