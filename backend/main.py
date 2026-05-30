"""
CertVerify Pro — FastAPI Application Factory
Main entry point for the backend API server.
"""
import os
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse

from backend.config import CORS_ORIGINS, FRONTEND_DIR, UPLOAD_DIR
from backend.database import create_tables

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(name)s] %(levelname)s: %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("certverify")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application startup and shutdown lifecycle."""
    logger.info("=" * 60)
    logger.info("  CertVerify Pro v2.0 — Starting Up")
    logger.info("=" * 60)

    # Create database tables
    create_tables()
    logger.info("[OK] Database tables created.")

    # Create upload directory
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    logger.info(f"[OK] Upload directory ready: {UPLOAD_DIR}")

    # Seed admin user if none exists
    _seed_admin_user()

    logger.info("[OK] Application ready. Serving on http://localhost:8000")
    logger.info("=" * 60)
    yield
    logger.info("CertVerify Pro shutting down.")


def _seed_admin_user():
    """Create default admin user on first run."""
    from backend.database import SessionLocal
    from backend.models.models import User
    from backend.services.auth_service import hash_password, get_user_by_email

    db = SessionLocal()
    try:
        admin = get_user_by_email(db, "admin@certverify.pro")
        if not admin:
            admin = User(
                email="admin@certverify.pro",
                name="System Administrator",
                password_hash=hash_password("admin123"),
                institution="CertVerify Pro",
                role="admin",
                is_verified=True,
                is_active=True,
            )
            db.add(admin)
            db.commit()
            logger.info("[OK] Default admin user created: admin@certverify.pro / admin123")
        else:
            logger.info("[OK] Admin user already exists.")
    finally:
        db.close()


# Create FastAPI app
app = FastAPI(
    title="CertVerify Pro",
    description="AI-Powered Certificate Authentication Platform",
    version="2.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routers
from backend.routers import auth, verify, history, profile, admin, health  # noqa: E402

app.include_router(health.router)
app.include_router(auth.router)
app.include_router(verify.router)
app.include_router(history.router)
app.include_router(profile.router)
app.include_router(admin.router)

# Mount static files
static_dir = os.path.join(FRONTEND_DIR, "static")
if os.path.exists(static_dir):
    app.mount("/static", StaticFiles(directory=static_dir), name="static")

# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred."},
    )


# SPA fallback — serve index.html for all non-API/static routes
@app.get("/{full_path:path}")
async def serve_spa(full_path: str):
    """Serve the React SPA for all frontend routes."""
    # Don't serve SPA for API or static paths
    if full_path.startswith("api/") or full_path.startswith("static/"):
        return JSONResponse(status_code=404, content={"detail": "Not found"})

    index_path = os.path.join(FRONTEND_DIR, "index.html")
    if os.path.exists(index_path):
        return FileResponse(index_path)

    return JSONResponse(
        status_code=503,
        content={"detail": "Frontend not found. Make sure frontend/index.html exists."},
    )
