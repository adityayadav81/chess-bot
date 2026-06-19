import type { BoardState, ChessPiece } from '../types';

/**
 * Parse a FEN piece-placement string into an 8×8 board.
 * Index [0][0] = a8 (black's queen rook), [7][7] = h1 (white's king rook).
 */
export function parseFEN(fen: string): BoardState {
  const board: BoardState = Array.from({ length: 8 }, () => Array(8).fill(null));
  if (!fen) return board;

  const piecePart = fen.split(' ')[0];
  const rows = piecePart.split('/');

  rows.forEach((row, rankIdx) => {
    let fileIdx = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        fileIdx += parseInt(ch, 10);
      } else {
        const color: 'w' | 'b' = ch === ch.toUpperCase() ? 'w' : 'b';
        board[rankIdx][fileIdx] = { type: ch, color } as ChessPiece;
        fileIdx++;
      }
    }
  });

  return board;
}

/** Convert canvas to base64 JPEG (no data-URI prefix). */
export function canvasToBase64(canvas: HTMLCanvasElement, quality = 0.85): string {
  return canvas.toDataURL('image/jpeg', quality).split(',')[1] ?? '';
}

export function formatTimestamp(date: Date | null): string {
  if (!date) return '--';
  return date.toLocaleTimeString('en-US', { hour12: false });
}

export function formatConfidence(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function formatLatency(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`;
}

/** Convert algebraic square name to [rank, file] indices (0-based, rank 0 = rank 8). */
export function squareToIndex(sq: string): [number, number] {
  const file = sq.charCodeAt(0) - 97;
  const rank = 8 - parseInt(sq[1], 10);
  return [rank, file];
}

export function validateFEN(fen: string): boolean {
  if (!fen) return false;
  const rows = fen.split(' ')[0].split('/');
  if (rows.length !== 8) return false;
  return rows.every((row) => {
    let count = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) count += parseInt(ch, 10);
      else if (/[pnbrqkPNBRQK]/.test(ch)) count++;
      else return false;
    }
    return count === 8;
  });
}
