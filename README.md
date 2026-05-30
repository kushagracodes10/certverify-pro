# CertVerify Pro v2.0

AI-Powered Certificate Authentication Platform for Jharkhand University System.

## Features

- **4-Stage AI Verification Pipeline**: University authenticity, database cross-reference, ResNet50 visual analysis, perceptual hash integrity
- **JWT Authentication**: Email signup with OTP verification, bcrypt password hashing, refresh token rotation
- **Multi-Page React SPA**: Dashboard, upload, history, profile, admin panel
- **Dark/Light Theme**: System-aware with manual toggle
- **Role-Based Access**: User and admin roles with protected routes
- **Production Ready**: Docker support, health checks, audit logging

## Quick Start

### Prerequisites
- Python 3.10+
- Tesseract OCR (`C:\Program Files\Tesseract-OCR\tesseract.exe`)

### Run Locally

```bash
# 1. Clone and navigate to the project
cd "gradio app"

# 2. Start the application
python run.py
```

The server will start at **http://localhost:8000**.

### Default Credentials

| Account | Email | Password |
|---|---|---|
| Admin | admin@certverify.pro | admin123 |

### Create a New Account

1. Go to http://localhost:8000/login
2. Click "Create Account"
3. Fill in your details
4. Check the **terminal** for the OTP code (console mode)
5. Enter the OTP to verify your email
6. Log in with your credentials

## Configuration

Copy `.env.example` to `.env` and configure:

| Variable | Description | Default |
|---|---|---|
| `SECRET_KEY` | JWT signing key | dev key |
| `DATABASE_URL` | Database connection | SQLite |
| `SMTP_MODE` | `console` or `smtp` | console |
| `SMTP_HOST` | SMTP server | smtp.gmail.com |
| `SMTP_USER` | Email address | — |
| `SMTP_PASS` | App password | — |
| `MODEL_PATH` | ResNet model file | resnetmodel.keras |

## API Documentation

Interactive API docs available at: **http://localhost:8000/api/docs**

### Key Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/signup` | Create account |
| POST | `/api/auth/login` | Login (returns JWT) |
| POST | `/api/auth/send-otp` | Send OTP email |
| POST | `/api/auth/verify-otp` | Verify OTP |
| POST | `/api/verify/upload` | Upload & verify certificate |
| GET | `/api/history` | Verification history |
| GET | `/api/admin/stats` | System statistics |
| GET | `/health` | Health check |

## Architecture

```
backend/
├── main.py              # FastAPI app + middleware
├── config.py            # Environment config
├── database.py          # SQLAlchemy engine
├── models/models.py     # ORM models
├── schemas/schemas.py   # Pydantic schemas
├── services/
│   ├── auth_service.py  # JWT, bcrypt, OTP
│   ├── email_service.py # SMTP/console OTP
│   ├── ai_service.py    # ResNet, OCR, hash
│   └── verification_service.py  # Pipeline
├── routers/             # API endpoints
└── middleware/           # Auth guards

frontend/
├── index.html           # SPA entry
└── static/
    ├── css/app.css      # Design system
    └── js/app.jsx       # React SPA
```

## Tech Stack

- **Backend**: FastAPI, SQLAlchemy, SQLite
- **Frontend**: React 18, React Router 6 (CDN)
- **AI/ML**: TensorFlow/ResNet50, Tesseract OCR, ImageHash
- **Auth**: JWT (python-jose), bcrypt (passlib)
- **Deployment**: Docker, Docker Compose

## Docker

```bash
docker-compose up --build
```

## License

Internal use — Jharkhand University System.
