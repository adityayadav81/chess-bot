// ─── Capture ─────────────────────────────────────────────────────────────────

export type CaptureStatus = 'idle' | 'active' | 'stopped' | 'error';

// ─── API Shapes ───────────────────────────────────────────────────────────────

export interface DetectionRequest {
  image: string; // base64-encoded JPEG
  debug?: boolean;
}

export interface BoardCoordinates {
  top_left: [number, number];
  top_right: [number, number];
  bottom_left: [number, number];
  bottom_right: [number, number];
}

export type PieceName =
  | 'white_pawn'   | 'white_knight' | 'white_bishop'
  | 'white_rook'   | 'white_queen'  | 'white_king'
  | 'black_pawn'   | 'black_knight' | 'black_bishop'
  | 'black_rook'   | 'black_queen'  | 'black_king'
  | 'empty';

export interface SquareDetection {
  square: string;      // algebraic notation e.g. "e4"
  piece: PieceName;
  confidence: number;  // 0–1
}

export interface DetectionResult {
  success: boolean;
  board_detected: boolean;
  confidence: number;
  processing_time_ms: number;
  squares_detected: number;
  fen: string;
  board_coordinates: BoardCoordinates | null;
  pieces: SquareDetection[];
  orientation: 'white_bottom' | 'black_bottom' | 'unknown';
  debug_image?: string; // base64 — only in debug mode
  error?: string;
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export interface FrameStats {
  frames_processed: number;
  avg_confidence: number;
  avg_latency_ms: number;
  detection_rate: number;
  last_processed_at: Date | null;
  best_confidence: number;
  worst_latency_ms: number;
}

// ─── Chess ────────────────────────────────────────────────────────────────────

export interface ChessPiece {
  /** FEN char: K Q R B N P k q r b n p */
  type: string;
  color: 'w' | 'b';
}

export type BoardState = (ChessPiece | null)[][];

// ─── Backend ──────────────────────────────────────────────────────────────────

export type BackendMode = 'mock' | 'live';

export interface BackendHealthState {
  checked: boolean;
  reachable: boolean;
  configured: boolean;
  url: string;
  version?: string;
  uptime_seconds?: number;
}
