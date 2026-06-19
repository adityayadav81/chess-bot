# ChessVision AI

A real-time computer vision system that detects a chessboard from a shared screen and generates a valid FEN string.  
Built as a college-level computer vision project using React + FastAPI + OpenCV.

---

## Architecture

```
Browser (React/Vite)
   └─ Screen Capture API  ──►  Hidden Canvas  ──►  base64 JPEG
                                                         │
                                                    POST /api/detect-board
                                                         │
                                            FastAPI + OpenCV backend
                                                         │
                    ┌────────────────────────────────────┤
                    │                                    │
              Board Detector                    Square Extractor
          (edge detection,                    (8×8 grid crop)
           perspective warp)                         │
                                            Piece Classifier
                                         (brightness, contour,
                                          silhouette analysis)
                                                     │
                                            FEN Generator
                                         (matrix → FEN string)
```

---

## Quick Start

### Frontend

```bash
npm install
npm run dev
# Open http://localhost:5173
```

### Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The frontend auto-detects the backend at `http://localhost:8000`.  
When the backend is unreachable, the UI falls back to **mock mode** (simulated detections).

---

## Image Processing Pipeline

| Step | Operation | OpenCV API |
|------|-----------|------------|
| 1 | Decode base64 JPEG | `cv2.imdecode` |
| 2 | Resize to max 1280 px | `cv2.resize` |
| 3 | Grayscale | `cv2.cvtColor` |
| 4 | Gaussian blur | `cv2.GaussianBlur` |
| 5 | Canny edge detection | `cv2.Canny` |
| 6 | Contour detection | `cv2.findContours` |
| 7 | 4-corner approximation | `cv2.approxPolyDP` |
| 8 | Perspective transform | `cv2.getPerspectiveTransform` |
| 9 | Extract 64 squares | Array slicing |
| 10 | Classify each piece | Brightness + contour features |
| 11 | Generate FEN | Custom encoder |

---

## Piece Classification

Each square is classified in three stages:

1. **Occupancy** — adaptive thresholding detects pixels inconsistent with the expected background.
2. **Color** — mean brightness of the top 60% of the cell distinguishes white (bright) from black (dark) pieces.
3. **Type** — bounding-box aspect ratio, fill ratio, contour vertex count, and relative height identify the piece type.

### Future YOLOv8 Upgrade

Replace the body of `classify_piece()` in `backend/services/piece_classifier.py`:

```python
from ultralytics import YOLO
_model = YOLO("chessvision_yolov8n.pt")

def classify_piece(square: Square, is_light_square: bool) -> PieceClassification:
    results = _model.predict(square.image, imgsz=64, verbose=False)
    cls_id = int(results[0].probs.top1)
    conf   = float(results[0].probs.top1conf)
    name   = _model.names[cls_id]
    return PieceClassification(square_name=square.name, piece=name, confidence=conf)
```

The API route, FEN generator, and all frontend code remain unchanged.

---

## API Reference

### `POST /api/detect-board`

**Request**
```json
{ "image": "<base64 JPEG>", "debug": false }
```

**Response**
```json
{
  "success": true,
  "board_detected": true,
  "confidence": 0.94,
  "processing_time_ms": 145.3,
  "squares_detected": 64,
  "fen": "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR",
  "board_coordinates": {
    "top_left": [42, 38], "top_right": [598, 38],
    "bottom_left": [42, 594], "bottom_right": [598, 594]
  },
  "pieces": [
    { "square": "e2", "piece": "white_pawn", "confidence": 0.91 }
  ],
  "orientation": "white_bottom"
}
```

### `GET /health`

Returns `{ "status": "ok" }`.

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:8000` | Backend base URL |
| `DEBUG_MODE` | `0` | Set to `1` to include debug overlay images |

---

## Project Structure

```
/
├── src/
│   ├── types/         — TypeScript interfaces
│   ├── services/      — API client + mock simulation
│   ├── hooks/         — useScreenCapture, useFrameProcessor, useChessDetection
│   ├── utils/         — FEN parser, formatters, validators
│   ├── components/    — React UI components
│   └── pages/         — Dashboard page
│
└── backend/
    ├── main.py
    ├── requirements.txt
    ├── routers/       — FastAPI route handlers
    ├── services/      — board_detector, square_extractor, piece_classifier, fen_generator
    ├── models/        — Pydantic schemas
    └── utils/         — image_utils, cv_helpers
```
