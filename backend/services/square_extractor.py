"""
Square extractor — divide a warped 8×8 board image into 64 cells.

Each cell is returned with a small border removed (inner crop) to
reduce edge bleed between adjacent squares.

Future upgrade
--------------
Replace with a learned grid detector if the perspective transform
gives imperfect alignment (e.g. for rotated boards).
"""

from __future__ import annotations
from dataclasses import dataclass

import cv2
import numpy as np


@dataclass
class Square:
    row: int       # 0 = rank 8, 7 = rank 1
    col: int       # 0 = file a, 7 = file h
    image: np.ndarray  # BGR cropped square
    name: str      # algebraic, e.g. "e4"


def extract_squares(board: np.ndarray, border_frac: float = 0.08) -> list[Square]:
    """
    Divide a square board image into 64 cells.

    Parameters
    ----------
    board       : square BGR image (warped board)
    border_frac : fraction of cell size to crop from each edge

    Returns
    -------
    List of 64 Square objects in row-major order (a8 first, h1 last).
    """
    size = board.shape[0]
    sq_size = size // 8
    border = max(1, int(sq_size * border_frac))

    # Normalise to a fixed size for consistent processing
    board = cv2.resize(board, (sq_size * 8, sq_size * 8))

    squares: list[Square] = []
    files = "abcdefgh"

    for row in range(8):
        for col in range(8):
            y0 = row * sq_size + border
            y1 = (row + 1) * sq_size - border
            x0 = col * sq_size + border
            x1 = (col + 1) * sq_size - border
            cell = board[y0:y1, x0:x1]

            rank = 8 - row
            name = f"{files[col]}{rank}"
            squares.append(Square(row=row, col=col, image=cell, name=name))

    return squares
