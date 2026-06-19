"""
OpenCV helper routines used across the detection pipeline.
"""

from __future__ import annotations
import math
import numpy as np
import cv2


def order_corners(pts: np.ndarray) -> np.ndarray:
    """
    Given four corner points (N×2), return them in the canonical order:
    [top-left, top-right, bottom-right, bottom-left].
    """
    pts = pts.reshape(4, 2).astype("float32")
    s = pts.sum(axis=1)
    diff = np.diff(pts, axis=1)

    ordered = np.zeros((4, 2), dtype="float32")
    ordered[0] = pts[np.argmin(s)]      # top-left: smallest sum
    ordered[2] = pts[np.argmax(s)]      # bottom-right: largest sum
    ordered[1] = pts[np.argmin(diff)]   # top-right: smallest diff
    ordered[3] = pts[np.argmax(diff)]   # bottom-left: largest diff
    return ordered


def four_point_transform(image: np.ndarray, pts: np.ndarray) -> np.ndarray:
    """
    Apply a perspective (bird's-eye) transform using four corner points.
    Output is a square image of side = max of the four side lengths.
    """
    src = order_corners(pts)
    tl, tr, br, bl = src

    # Compute output size
    width_top   = np.linalg.norm(tr - tl)
    width_bot   = np.linalg.norm(br - bl)
    height_left  = np.linalg.norm(bl - tl)
    height_right = np.linalg.norm(br - tr)
    side = int(max(width_top, width_bot, height_left, height_right))

    dst = np.array([[0, 0], [side - 1, 0], [side - 1, side - 1], [0, side - 1]], dtype="float32")
    M = cv2.getPerspectiveTransform(src, dst)
    return cv2.warpPerspective(image, M, (side, side)), src


def is_roughly_square(contour: np.ndarray, tolerance: float = 0.35) -> bool:
    """
    Return True if the convex-hull bounding box is roughly square,
    i.e. aspect ratio within tolerance of 1.0.
    """
    x, y, w, h = cv2.boundingRect(contour)
    if h == 0:
        return False
    ratio = w / h
    return abs(ratio - 1.0) < tolerance


def contour_area_fraction(contour: np.ndarray, image_shape: tuple) -> float:
    """Fraction of the image area covered by this contour."""
    img_area = image_shape[0] * image_shape[1]
    return cv2.contourArea(contour) / img_area if img_area > 0 else 0.0
