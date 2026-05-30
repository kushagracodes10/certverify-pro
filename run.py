"""
CertVerify Pro — Single-command startup script.
Usage: python run.py
"""
import os
import sys
import subprocess


def check_dependencies():
    """Install any missing Python packages."""
    required = [
        "fastapi", "uvicorn", "sqlalchemy", "python-jose", "passlib",
        "bcrypt", "python-dotenv", "python-multipart", "aiofiles",
        "tensorflow", "opencv-python", "pytesseract", "pandas",
        "numpy", "pillow", "imagehash", "thefuzz",
    ]
    missing = []
    for pkg in required:
        pkg_name = pkg.replace("-", "_")
        try:
            __import__(pkg_name)
        except ImportError:
            missing.append(pkg)

    if missing:
        print(f"[SETUP] Installing missing packages: {', '.join(missing)}")
        subprocess.check_call([sys.executable, "-m", "pip", "install", *missing, "--quiet"])
        print("[SETUP] Dependencies installed.")


def create_env_file():
    """Create .env from .env.example if it doesn't exist."""
    if not os.path.exists(".env") and os.path.exists(".env.example"):
        import shutil
        shutil.copy(".env.example", ".env")
        print("[SETUP] Created .env from .env.example")


def main():
    print("\n" + "=" * 60)
    print("  CertVerify Pro v2.0 — Starting Up")
    print("=" * 60 + "\n")

    # Ensure we're in the right directory
    script_dir = os.path.dirname(os.path.abspath(__file__))
    os.chdir(script_dir)

    # Create upload directory
    os.makedirs("uploads", exist_ok=True)

    # Create .env if needed
    create_env_file()

    # Start the FastAPI server
    print("[OK] Starting server on http://localhost:8000")
    print("[OK] API docs available at http://localhost:8000/api/docs")
    print("[OK] Press Ctrl+C to stop\n")

    import uvicorn
    uvicorn.run(
        "backend.main:app",
        host="0.0.0.0",
        port=8000,
        reload=False,
        log_level="info",
    )


if __name__ == "__main__":
    main()
