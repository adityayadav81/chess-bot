"""
FEN generator — converts a classified 8×8 board matrix to standard FEN.

FEN piece-placement encodes ranks 8→1, files a→h.
Consecutive empty squares are represented by their count (1–8).

Example
-------
Starting position:
    rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR
"""

from __future__ import annotations

from services.piece_classifier import PieceClassification


# Maps piece name → FEN character
PIECE_TO_FEN: dict[str, str] = {
    "white_pawn":   "P", "white_knight": "N", "white_bishop": "B",
    "white_rook":   "R", "white_queen":  "Q", "white_king":   "K",
    "black_pawn":   "p", "black_knight": "n", "black_bishop": "b",
    "black_rook":   "r", "black_queen":  "q", "black_king":   "k",
}


def generate_fen(pieces: list[PieceClassification]) -> str:
    """
    Build a FEN piece-placement string from 64 classified squares.

    Parameters
    ----------
    pieces : list of PieceClassification, length 64, in row-major order
             (a8…h8, a7…h7, …, a1…h1).

    Returns
    -------
    FEN piece-placement string (the part before the first space).
    """
    # Build 8×8 matrix
    board: list[list[str]] = [["" for _ in range(8)] for _ in range(8)]

    for pc in pieces:
        sq = pc.square_name           # e.g. "e4"
        file_idx = ord(sq[0]) - ord("a")   # 0–7
        rank_idx = 8 - int(sq[1])          # 0 = rank 8, 7 = rank 1
        if 0 <= rank_idx < 8 and 0 <= file_idx < 8:
            board[rank_idx][file_idx] = PIECE_TO_FEN.get(pc.piece, "")

    # Encode each rank
    ranks: list[str] = []
    for row in board:
        rank_str = ""
        empty = 0
        for cell in row:
            if cell == "":
                empty += 1
            else:
                if empty:
                    rank_str += str(empty)
                    empty = 0
                rank_str += cell
        if empty:
            rank_str += str(empty)
        ranks.append(rank_str)

    return "/".join(ranks)


def validate_fen(fen: str) -> bool:
    """Return True if the piece-placement part of a FEN string is structurally valid."""
    if not fen:
        return False
    rows = fen.split(" ")[0].split("/")
    if len(rows) != 8:
        return False
    for row in rows:
        count = 0
        for ch in row:
            if ch.isdigit():
                count += int(ch)
            elif ch in "pnbrqkPNBRQK":
                count += 1
            else:
                return False
        if count != 8:
            return False
    return True
