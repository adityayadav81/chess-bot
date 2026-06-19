"""
/api/detect-board — main detection endpoint.

Full pipeline
-------------
1. Decode base64 image
2. Run board detector (contour + perspective transform)
3. Extract 64 squares
4. Classify each square
5. Detect board orientation
6. Generate + validate FEN
7. Return structured response (+ optional debug overlay)
"""

from __future__ import annotations
import time
import logging

import cv2
import numpy as np
from fastapi import APIRouter, HTTPException

from models.schemas import DetectionRequest, DetectionResponse, BoardCoordinates, SquareDetection
from services.board_detector import detect_board
from services.square_extractor import extract_squares
from services.piece_classifier import classify_piece
from services.fen_generator import generate_fen, validate_fen
from utils.image_utils import base64_to_cv2, cv2_to_base64

log = logging.getLogger(__name__)
router = APIRouter()


@router.post("/detect-board", response_model=DetectionResponse)
async def detect_board_endpoint(req: DetectionRequest) -> DetectionResponse:
    t_start = time.perf_counter()

    # ── 1. Decode image ──────────────────────────────────────────────
    try:
        image = base64_to_cv2(req.image)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    # ── 2. Detect board ──────────────────────────────────────────────
    detection = detect_board(image)

    if not detection.found or detection.board_image is None:
        elapsed = (time.perf_counter() - t_start) * 1000
        return DetectionResponse(
            success=True,
            board_detected=False,
            confidence=round(detection.confidence, 3),
            processing_time_ms=round(elapsed, 1),
        )

    board_img = detection.board_image

    # ── 3. Extract 64 squares ────────────────────────────────────────
    squares = extract_squares(board_img)

    # ── 4. Classify each square ──────────────────────────────────────
    classifications = []
    for sq in squares:
        is_light = (sq.row + sq.col) % 2 == 0
        result = classify_piece(sq, is_light_square=is_light)
        classifications.append(result)

    # ── 5. Board orientation ─────────────────────────────────────────
    orientation = _detect_orientation(board_img)

    # ── 6. FEN generation ────────────────────────────────────────────
    if orientation == "black_bottom":
        # Flip board so FEN is always from white's perspective
        classifications = list(reversed(classifications))

    fen = generate_fen(classifications)
    fen_valid = validate_fen(fen)
    if not fen_valid:
        log.warning("Generated FEN failed validation: %s", fen)
        fen = ""

    # ── 7. Piece list for response ───────────────────────────────────
    piece_list = [
        SquareDetection(square=c.square_name, piece=c.piece, confidence=c.confidence)
        for c in classifications
        if c.piece != "empty"
    ]

    # ── Debug overlay ─────────────────────────────────────────────────
    debug_image_b64 = None
    if req.debug and detection.corners is not None:
        debug_image_b64 = _build_debug_image(image, detection.corners, squares, classifications)

    # ── Build response ───────────────────────────────────────────────
    elapsed = (time.perf_counter() - t_start) * 1000

    coords = None
    if detection.corners is not None:
        tl, tr, br, bl = detection.corners.astype(int)
        coords = BoardCoordinates(
            top_left=tuple(tl.tolist()),
            top_right=tuple(tr.tolist()),
            bottom_left=tuple(bl.tolist()),
            bottom_right=tuple(br.tolist()),
        )

    return DetectionResponse(
        success=True,
        board_detected=True,
        confidence=round(detection.confidence, 3),
        processing_time_ms=round(elapsed, 1),
        squares_detected=64,
        fen=fen,
        board_coordinates=coords,
        pieces=piece_list,
        orientation=orientation,
        debug_image=debug_image_b64,
    )


# ── Helpers ───────────────────────────────────────────────────────────────────

def _detect_orientation(board: np.ndarray) -> str:
    """
    Determine if white is at the bottom by comparing average brightness
    of the last two rows vs the first two rows.
    White pieces (bright) at the bottom → rank 1-2 brighter than rank 7-8.
    """
    h = board.shape[0]
    sq = h // 8
    top_strip    = board[:sq * 2, :]
    bottom_strip = board[h - sq * 2:, :]

    mean_top    = float(np.mean(cv2.cvtColor(top_strip,    cv2.COLOR_BGR2GRAY)))
    mean_bottom = float(np.mean(cv2.cvtColor(bottom_strip, cv2.COLOR_BGR2GRAY)))

    if mean_bottom > mean_top + 15:
        return "white_bottom"
    elif mean_top > mean_bottom + 15:
        return "black_bottom"
    return "unknown"


def _build_debug_image(
    orig: np.ndarray,
    corners: np.ndarray,
    squares: list,
    classifications: list,
) -> str:
    """
    Draw the detected board contour, corner markers, and piece labels
    onto the original image. Return as base64 JPEG.
    """
    debug = orig.copy()
    pts = corners.astype(int)

    # Board outline
    cv2.polylines(debug, [pts], True, (0, 255, 100), 3)

    # Corner markers
    for pt in pts:
        cv2.circle(debug, tuple(pt), 8, (0, 100, 255), -1)
        cv2.circle(debug, tuple(pt), 10, (255, 255, 255), 2)

    return cv2_to_base64(debug)
