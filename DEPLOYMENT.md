# Deployment Guide — ChessVision AI

Users need nothing installed. They open the website and use it.

---

## Architecture

```
Browser (React SPA — Vercel / Netlify / any static host)
    │
    │  HTTPS  POST /api/detect-board
    ▼
Cloud Backend (FastAPI — Railway or Render)
    │
    ▼
OpenCV image processing → FEN string
```

---

## Backend — Deploy to Railway

**One-time setup (5 minutes)**

1. Fork or push the repository to GitHub.

2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**.

3. Select the repository. Railway detects `backend/nixpacks.toml` automatically.

   If your backend is in a subdirectory, set **Root Directory** to `/backend` in Railway settings.

4. Railway sets `PORT` for you. The start command in `nixpacks.toml` uses `$PORT`:
   ```
   uvicorn main:app --host 0.0.0.0 --port $PORT
   ```

5. Add environment variables in the Railway dashboard:

   | Variable | Value |
   |----------|-------|
   | `ALLOWED_ORIGINS` | `https://your-frontend.vercel.app` |
   | `LOG_LEVEL` | `INFO` |
   | `DEBUG_MODE` | `0` |

6. After deploy, copy the Railway public URL (e.g. `https://chessvision-api.up.railway.app`).

7. In your **frontend** environment, set:
   ```
   VITE_API_URL=https://chessvision-api.up.railway.app
   ```

8. Redeploy the frontend. Done.

**Health check URLs**
- `GET /health` — liveness probe
- `GET /health/ready` — readiness probe (verifies OpenCV)
- `GET /docs` — auto-generated Swagger UI

---

## Backend — Deploy to Render

**One-time setup (5 minutes)**

1. Fork or push the repository to GitHub.

2. Go to [render.com](https://render.com) → **New** → **Web Service** → connect your repo.

3. Configure the service:

   | Setting | Value |
   |---------|-------|
   | **Root Directory** | `backend` |
   | **Runtime** | Python 3 |
   | **Build Command** | `pip install -r requirements.txt` |
   | **Start Command** | `uvicorn main:app --host 0.0.0.0 --port $PORT` |
   | **Health Check Path** | `/health` |

4. Add environment variables:

   | Variable | Value |
   |----------|-------|
   | `PYTHON_VERSION` | `3.11.0` |
   | `ALLOWED_ORIGINS` | `https://your-frontend.vercel.app` |
   | `LOG_LEVEL` | `INFO` |

5. After deploy, copy the Render URL (e.g. `https://chessvision-api.onrender.com`).

6. Set `VITE_API_URL` in your frontend and redeploy.

> **Note:** Render free-tier services spin down after 15 minutes of inactivity.  
> The first request after a cold start may take 30–60 seconds.  
> Use Railway (always-on free tier) or Render paid tier to avoid this.

---

## Frontend — Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your repo.

2. Set **Root Directory** to `/` (the project root with `package.json`).

3. Framework preset: **Vite**.

4. Add environment variable:
   ```
   VITE_API_URL = https://your-backend-url.up.railway.app
   ```

5. Click **Deploy**.

---

## Frontend — Deploy to Netlify

1. Go to [netlify.com](https://netlify.com) → **Add New Site** → **Import from Git**.

2. Build settings:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`

3. Add environment variable:
   ```
   VITE_API_URL = https://your-backend-url.up.railway.app
   ```

4. Deploy.

---

## Environment Variables Reference

### Backend (Railway / Render)

| Variable | Default | Required | Description |
|----------|---------|----------|-------------|
| `PORT` | `8000` | Auto-set by platform | Server listen port |
| `ALLOWED_ORIGINS` | `*` | Yes (production) | Comma-separated CORS origins |
| `LOG_LEVEL` | `INFO` | No | `DEBUG` \| `INFO` \| `WARNING` \| `ERROR` |
| `DEBUG_MODE` | `0` | No | `1` to attach annotated debug images |
| `PYTHON_VERSION` | `3.11.0` | Render only | Python runtime version |

### Frontend (Vercel / Netlify)

| Variable | Default | Required | Description |
|----------|---------|----------|-------------|
| `VITE_API_URL` | (empty) | Yes (production) | Full HTTPS URL of deployed backend |

---

## Mock Mode

When `VITE_API_URL` is not set (or the backend is unreachable), the frontend
automatically switches to **mock mode**:

- Simulates 88% board detection rate
- Cycles through 8 real game positions
- Simulates 60–300 ms processing latency
- All UI features work identically to live mode

This means users can explore the full interface without any backend.

---

## Production CORS

For security, always restrict CORS in production:

```
ALLOWED_ORIGINS=https://chessvision.vercel.app,https://www.chessvision.ai
```

Multiple origins are comma-separated. Wildcards (`*`) should only be used during development.

---

## Cold Start Warning (Render free tier)

Render's free-tier web services hibernate after 15 minutes of inactivity.
The frontend shows a "Backend unreachable" banner and falls back to mock mode
until the backend wakes up (~30–60 s). On the next request it will be live again.

To prevent cold starts:
- Use Railway (no cold starts on free tier)
- Use Render paid tier (always-on)
- Add an external uptime monitor (UptimeRobot pings `/health` every 14 min)
