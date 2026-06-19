"""
ChessVision AI — FastAPI application
=====================================
Cloud deployment (Railway / Render):
    The platform reads PORT from the environment.
    Start command:  uvicorn main:app --host 0.0.0.0 --port $PORT

Environment variables
---------------------
PORT            (int)   Platform-injected port. Default: 8000.
ALLOWED_ORIGINS (str)   Comma-separated list of allowed CORS origins.
                        Defaults to "*" when unset (dev/staging).
                        In production set to your Vercel / Netlify URL, e.g.:
                        ALLOWED_ORIGINS=https://chessvision.vercel.app,https://your-custom-domain.com
DEBUG_MODE      (0|1)   Attach annotated debug images to every response.
LOG_LEVEL       (str)   Python logging level. Default: INFO.
"""

from __future__ import annotations

import logging
import os
import time
from datetime import datetime, timezone

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from routers.detect import router as detect_router

# ── Logging ───────────────────────────────────────────────────────────────────
log_level = os.getenv("LOG_LEVEL", "INFO").upper()
logging.basicConfig(
    level=log_level,
    format="%(asctime)s  %(levelname)-8s  %(name)s  %(message)s",
    datefmt="%Y-%m-%dT%H:%M:%S",
)
log = logging.getLogger("chessvision")

# ── CORS origins ──────────────────────────────────────────────────────────────
_raw_origins = os.getenv("ALLOWED_ORIGINS", "*")
if _raw_origins.strip() == "*":
    ALLOWED_ORIGINS = ["*"]
    log.warning("CORS is open to all origins — set ALLOWED_ORIGINS in production.")
else:
    ALLOWED_ORIGINS = [o.strip() for o in _raw_origins.split(",") if o.strip()]
    log.info("CORS restricted to: %s", ALLOWED_ORIGINS)

# ── App startup time (used by /health) ────────────────────────────────────────
_startup_time = time.time()

# ── FastAPI app ───────────────────────────────────────────────────────────────
app = FastAPI(
    title="ChessVision AI",
    description=(
        "Real-time chessboard detection from browser screen-share frames. "
        "Accepts a base64 JPEG and returns a detected FEN string."
    ),
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-Request-ID"],
    expose_headers=["X-Processing-Time"],
)

# ── Request timing middleware ─────────────────────────────────────────────────
@app.middleware("http")
async def add_timing_header(request: Request, call_next):
    t0 = time.perf_counter()
    response = await call_next(request)
    ms = (time.perf_counter() - t0) * 1000
    response.headers["X-Processing-Time"] = f"{ms:.1f}ms"
    return response

# ── Routes ────────────────────────────────────────────────────────────────────
app.include_router(detect_router, prefix="/api", tags=["Detection"])


# ── Health endpoints ──────────────────────────────────────────────────────────
@app.get("/health", tags=["Health"])
async def health():
    """
    Basic liveness probe used by Railway / Render and the frontend status check.
    Returns 200 while the process is running.
    """
    uptime_s = int(time.time() - _startup_time)
    return {
        "status": "ok",
        "service": "chessvision-ai",
        "version": "2.0.0",
        "uptime_seconds": uptime_s,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/health/ready", tags=["Health"])
async def readiness():
    """
    Readiness probe — verifies OpenCV and NumPy are importable.
    Returns 503 if a required library is missing.
    """
    try:
        import cv2
        import numpy as np
        return {
            "status": "ready",
            "opencv_version": cv2.__version__,
            "numpy_version": np.__version__,
        }
    except ImportError as exc:
        return JSONResponse(
            status_code=503,
            content={"status": "not_ready", "error": str(exc)},
        )


@app.get("/", tags=["Health"])
async def root():
    """Root — redirect-friendly landing for platform health checks."""
    return {
        "service": "ChessVision AI",
        "docs": "/docs",
        "health": "/health",
        "detect": "POST /api/detect-board",
    }


# ── Startup / shutdown events ─────────────────────────────────────────────────
@app.on_event("startup")
async def on_startup():
    port = os.getenv("PORT", "8000")
    log.info("ChessVision AI started — listening on port %s", port)
    log.info("CORS origins: %s", ALLOWED_ORIGINS)
    log.info("Debug mode: %s", os.getenv("DEBUG_MODE", "0"))


@app.on_event("shutdown")
async def on_shutdown():
    log.info("ChessVision AI shutting down.")
