"""
Image utility helpers — base64 ↔ OpenCV conversion.
"""

from __future__ import annotations
import base64
import numpy as np
import cv2


def base64_to_cv2(b64: str) -> np.ndarray:
    """
    Decode a base64 JPEG string (with or without data-URI prefix)
    into a BGR OpenCV image array.

    Raises ValueError if the string cannot be decoded.
    """
    # Strip optional data-URI header
    if "," in b64:
        b64 = b64.split(",", 1)[1]

    try:
        raw = base64.b64decode(b64)
    except Exception as exc:
        raise ValueError(f"Invalid base64 data: {exc}") from exc

    arr = np.frombuffer(raw, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)

    if img is None:
        raise ValueError("Could not decode image — ensure the payload is a valid JPEG.")

    return img


def cv2_to_base64(img: np.ndarray, quality: int = 85) -> str:
    """Encode an OpenCV BGR image as a base64 JPEG string."""
    ok, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, quality])
    if not ok:
        raise RuntimeError("Failed to encode image to JPEG.")
    return base64.b64encode(buf.tobytes()).decode("utf-8")
