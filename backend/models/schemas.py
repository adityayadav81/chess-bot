"""
Pydantic request/response schemas for the detect-board endpoint.
"""

from __future__ import annotations
from typing import List, Optional, Tuple, Literal
from pydantic import BaseModel, Field


class DetectionRequest(BaseModel):
    image: str = Field(..., description="Base64-encoded JPEG frame from the browser canvas")
    debug: bool = Field(False, description="If true, attach annotated debug image in response")


class BoardCoordinates(BaseModel):
    top_left: Tuple[int, int]
    top_right: Tuple[int, int]
    bottom_left: Tuple[int, int]
    bottom_right: Tuple[int, int]


class SquareDetection(BaseModel):
    square: str = Field(..., examples=["e4"], description="Algebraic square name")
    piece: str = Field(..., description="Piece name or 'empty'")
    confidence: float = Field(..., ge=0.0, le=1.0)


class DetectionResponse(BaseModel):
    success: bool
    board_detected: bool
    confidence: float = Field(..., ge=0.0, le=1.0)
    processing_time_ms: float
    squares_detected: int = Field(0, ge=0, le=64)
    fen: str = ""
    board_coordinates: Optional[BoardCoordinates] = None
    pieces: List[SquareDetection] = []
    orientation: Literal["white_bottom", "black_bottom", "unknown"] = "unknown"
    debug_image: Optional[str] = None  # base64 annotated image
    error: Optional[str] = None
