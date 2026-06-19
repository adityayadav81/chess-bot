"""
Board detector — locates a chessboard in a full-screen frame.

Pipeline
--------
1. Resize input to a manageable width (max 1280 px).
2. Convert to grayscale.
3. Apply Gaussian blur to reduce noise.
4. Apply Canny edge detection.
5. Find contours and select the largest approximately-square one
   that covers a reasonable fraction of the image.
6. Approximate the contour to 4 corners.
7. Apply a perspective transform (bird's-eye view).
8. Return the warped board image + corner coordinates.

Future upgrade
--------------
Replace contour detection with a YOLO-based board localiser —
the interface (detect_board) stays the same.
"""

from __future__ import annotations
from dataclasses import dataclass
from typing import Optional

import cv2
import numpy as np

from utils.cv_helpers import order_corners, four_point_transform, is_roughly_square, contour_area_fraction


@dataclass
class BoardDetectionResult:
    found: bool
    board_image: Optional[np.ndarray]  # warped square board image
    corners: Optional[np.ndarray]      # (4, 2) float32, original image coords
    confidence: float


def detect_board(image: np.ndarray) -> BoardDetectionResult:
    """
    Locate and extract the chessboard from a full-screen frame.

    Parameters
    ----------
    image : BGR OpenCV array

    Returns
    -------
    BoardDetectionResult
    """
    orig = image.copy()

    # ── 1. Resize ───────────────────────────────────────────────────
    max_width = 1280
    h, w = image.shape[:2]
    scale = 1.0
    if w > max_width:
        scale = max_width / w
        image = cv2.resize(image, (max_width, int(h * scale)))

    # ── 2-3. Grayscale + blur ───────────────────────────────────────
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (7, 7), 0)

    # ── 4. Edge detection ───────────────────────────────────────────
    edges = cv2.Canny(blurred, 30, 120)

    # Dilate edges slightly to close small gaps
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (3, 3))
    edges = cv2.dilate(edges, kernel, iterations=1)

    # ── 5. Contours ─────────────────────────────────────────────────
    contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return BoardDetectionResult(found=False, board_image=None, corners=None, confidence=0.0)

    # Sort by area descending
    contours = sorted(contours, key=cv2.contourArea, reverse=True)

    board_contour = None
    for cnt in contours[:8]:  # inspect only the largest candidates
        area_frac = contour_area_fraction(cnt, image.shape)
        if area_frac < 0.03:  # too small — skip
            continue

        peri = cv2.arcLength(cnt, True)
        approx = cv2.approxPolyDP(cnt, 0.02 * peri, True)

        if len(approx) == 4 and is_roughly_square(approx):
            board_contour = approx
            break

    if board_contour is None:
        # Fallback: try largest contour even if not 4 corners
        cnt = contours[0]
        peri = cv2.arcLength(cnt, True)
        approx = cv2.approxPolyDP(cnt, 0.04 * peri, True)
        if len(approx) < 4:
            return BoardDetectionResult(found=False, board_image=None, corners=None, confidence=0.0)
        # Use bounding rect corners as fallback
        x, y, bw, bh = cv2.boundingRect(approx)
        board_contour = np.array([[x, y], [x + bw, y], [x + bw, y + bh], [x, y + bh]])

    # ── 6-7. Perspective transform ──────────────────────────────────
    # Scale corners back to original image space
    corners_scaled = (board_contour.reshape(4, 2) / scale).astype("float32")
    warped, corners_ordered = four_point_transform(orig, corners_scaled)

    # ── Confidence heuristic ─────────────────────────────────────────
    # Based on how well the detected region looks like an 8×8 grid
    confidence = _estimate_confidence(warped)

    return BoardDetectionResult(
        found=True,
        board_image=warped,
        corners=corners_ordered,
        confidence=confidence,
    )


def _estimate_confidence(board: np.ndarray) -> float:
    """
    Rough confidence estimate: check for alternating-intensity pattern
    consistent with a chessboard.
    """
    size = 400
    board = cv2.resize(board, (size, size))
    gray = cv2.cvtColor(board, cv2.COLOR_BGR2GRAY)
    sq = size // 8

    light_vals, dark_vals = [], []
    for r in range(8):
        for c in range(8):
            cell = gray[r * sq:(r + 1) * sq, c * sq:(c + 1) * sq]
            mean_val = float(np.mean(cell))
            if (r + c) % 2 == 0:
                light_vals.append(mean_val)
            else:
                dark_vals.append(mean_val)

    if not light_vals or not dark_vals:
        return 0.5

    contrast = abs(np.mean(light_vals) - np.mean(dark_vals)) / 255.0
    # Map contrast [0, 0.4+] → confidence [0.5, 0.98]
    conf = 0.5 + min(contrast / 0.4, 1.0) * 0.48
    return round(float(conf), 3)
