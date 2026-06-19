"""
Piece classifier — determines what piece (if any) occupies each square.

Current approach: classical computer vision
-------------------------------------------
1. **Occupancy detection** — compare mean brightness of the cell's inner
   region against the expected background (light/dark square).  A large
   deviation indicates a piece is present.

2. **Color classification (white vs black)** — occupied squares are
   further tested: white pieces have a high mean brightness in the upper
   portion of the cell; black pieces are darker.

3. **Type classification** — silhouette/contour features (height, width,
   number of contour vertices) are used to distinguish piece types:
   - Pawn   : small, narrow silhouette
   - Rook   : tall rectangle, flat top
   - Knight : irregular top
   - Bishop : tall, narrow with pointed top
   - Queen  : tallest + widest combined
   - King   : tall with distinct cross silhouette

These heuristics work well under controlled conditions.

Future upgrade (YOLOv8 / CNN)
------------------------------
Replace `classify_piece` with a call to a loaded YOLOv8 or CNN model.
The `Square` dataclass interface and the return type (`PieceClassification`)
remain unchanged — only the body of `classify_piece` needs updating.

    from ultralytics import YOLO
    _model = YOLO("chessvision_yolov8.pt")

    def classify_piece(square: Square, ...) -> PieceClassification:
        results = _model.predict(square.image, ...)
        ...
"""

from __future__ import annotations
from dataclasses import dataclass

import cv2
import numpy as np

from services.square_extractor import Square


@dataclass
class PieceClassification:
    square_name: str
    piece: str       # e.g. "white_knight" or "empty"
    confidence: float


# ── Piece names ────────────────────────────────────────────────────────────────

PIECE_NAMES = {
    ("w", "pawn"):   "white_pawn",   ("b", "pawn"):   "black_pawn",
    ("w", "knight"): "white_knight", ("b", "knight"): "black_knight",
    ("w", "bishop"): "white_bishop", ("b", "bishop"): "black_bishop",
    ("w", "rook"):   "white_rook",   ("b", "rook"):   "black_rook",
    ("w", "queen"):  "white_queen",  ("b", "queen"):  "black_queen",
    ("w", "king"):   "white_king",   ("b", "king"):   "black_king",
}


def classify_piece(square: Square, is_light_square: bool) -> PieceClassification:
    """
    Classify the occupant of a single chessboard square.

    Parameters
    ----------
    square          : extracted cell image + metadata
    is_light_square : True for a8, c8, … (white background squares)

    Returns
    -------
    PieceClassification
    """
    img = square.image
    if img.size == 0:
        return PieceClassification(square_name=square.name, piece="empty", confidence=0.5)

    h, w = img.shape[:2]
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # ── 1. Occupancy ────────────────────────────────────────────────
    occupied, occ_conf = _is_occupied(gray, is_light_square)
    if not occupied:
        return PieceClassification(square_name=square.name, piece="empty", confidence=occ_conf)

    # ── 2. Color ────────────────────────────────────────────────────
    color, col_conf = _classify_color(img, gray, is_light_square)

    # ── 3. Type ─────────────────────────────────────────────────────
    piece_type, type_conf = _classify_type(gray)

    name = PIECE_NAMES.get((color, piece_type), f"{color}_{piece_type}")
    confidence = round(float(np.mean([occ_conf, col_conf, type_conf])), 3)

    return PieceClassification(square_name=square.name, piece=name, confidence=confidence)


# ── Private helpers ───────────────────────────────────────────────────────────


def _is_occupied(gray: np.ndarray, is_light: bool) -> tuple[bool, float]:
    """
    Detect occupancy via brightness deviation.

    A light square has a baseline mean of ~180-220; dark ~80-130.
    A piece disrupts this, causing a significant standard deviation.
    """
    std = float(np.std(gray))
    mean = float(np.mean(gray))

    # Expected backgrounds
    expected = 195.0 if is_light else 100.0
    deviation = abs(mean - expected) / 255.0
    std_score = min(std / 60.0, 1.0)  # high std → occupied

    # Adaptive thresholding for piece silhouette
    thresh = cv2.adaptiveThreshold(
        gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 11, 4
    )
    piece_pixels = int(np.sum(thresh > 0))
    total_pixels = gray.size
    fill_ratio = piece_pixels / total_pixels

    # Combine signals
    score = 0.4 * std_score + 0.3 * deviation + 0.3 * min(fill_ratio / 0.15, 1.0)
    occupied = score > 0.35
    conf = min(0.5 + score * 0.5, 0.98)

    return occupied, round(conf, 3)


def _classify_color(
    bgr: np.ndarray,
    gray: np.ndarray,
    is_light_square: bool,
) -> tuple[str, float]:
    """
    White pieces are bright; black pieces are dark.

    We look at the top 60% of the cell (the piece body, not the base)
    and compare brightness to the expected square background.
    """
    h = gray.shape[0]
    top_region = gray[: int(h * 0.6), :]
    mean_top = float(np.mean(top_region))

    # HSV saturation can help distinguish pieces from background
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    saturation = float(np.mean(hsv[:, :, 1]))

    # Threshold: pieces with mean > 140 tend to be white
    if mean_top > 140:
        color = "w"
        conf = min(0.6 + (mean_top - 140) / 200, 0.97)
    else:
        color = "b"
        conf = min(0.6 + (140 - mean_top) / 140, 0.97)

    return color, round(conf, 3)


def _classify_type(gray: np.ndarray) -> tuple[str, float]:
    """
    Classify piece type from silhouette features.

    Features used
    -------------
    - aspect_ratio   : width / height of the bounding rectangle
    - fill_ratio     : filled pixels / bounding area
    - vertex_count   : approx polygon vertices of the largest contour
    - height_frac    : bounding height / cell height

    These thresholds were hand-tuned on classic Staunton piece sets.
    """
    h_img, w_img = gray.shape[:2]

    # Binary mask of likely piece pixels
    _, thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    if not contours:
        return "pawn", 0.5

    # Largest contour
    cnt = max(contours, key=cv2.contourArea)
    x, y, bw, bh = cv2.boundingRect(cnt)

    if bh == 0 or bw == 0:
        return "pawn", 0.5

    aspect = bw / bh
    fill_ratio = cv2.contourArea(cnt) / (bw * bh + 1e-6)
    height_frac = bh / h_img

    peri = cv2.arcLength(cnt, True)
    approx = cv2.approxPolyDP(cnt, 0.04 * peri, True)
    vertices = len(approx)

    # ── Heuristic rules ────────────────────────────────────────────
    # King: very tall, distinctive cross near top
    if height_frac > 0.75 and aspect < 0.6 and vertices > 8:
        return "king", 0.72

    # Queen: tallest piece, wide skirt
    if height_frac > 0.70 and aspect > 0.5:
        return "queen", 0.70

    # Bishop: tall, narrow, pointed top
    if height_frac > 0.60 and aspect < 0.5 and fill_ratio < 0.55:
        return "bishop", 0.68

    # Rook: tall rectangle, flat top
    if height_frac > 0.55 and aspect > 0.55 and fill_ratio > 0.55:
        return "rook", 0.68

    # Knight: medium height, irregular outline (many vertices)
    if 0.45 < height_frac < 0.70 and vertices > 7:
        return "knight", 0.65

    # Pawn: small, rounded
    return "pawn", 0.63
