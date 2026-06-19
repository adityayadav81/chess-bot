import type { DetectionRequest, DetectionResult, SquareDetection, PieceName } from '../types';

/**
 * Cloud API service
 * -----------------
 * When VITE_API_URL is set (pointing at Railway / Render), requests go live.
 * When it is absent or empty, mock mode is used automatically — no backend
 * installation needed for development or demo purposes.
 */

const CONFIGURED_API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.trim();

// True when no backend URL is configured at build time
const NO_BACKEND_CONFIGURED = !CONFIGURED_API_URL;

const API_BASE_URL = CONFIGURED_API_URL || 'http://localhost:8000';

// ── State ─────────────────────────────────────────────────────────────────────

let _useMock = NO_BACKEND_CONFIGURED;


export function setUseMock(value: boolean) {
  _useMock = value;
}

export function getUseMock(): boolean {
  return _useMock;
}

export function getApiBaseUrl(): string {
  return API_BASE_URL;
}

export function isBackendConfigured(): boolean {
  return !NO_BACKEND_CONFIGURED;
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function detectBoard(req: DetectionRequest): Promise<DetectionResult> {
  if (_useMock) return mockDetection();

  try {
    const res = await fetch(`${API_BASE_URL}/api/detect-board`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
      signal: AbortSignal.timeout(10_000),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error((body as { detail?: string }).detail ?? `HTTP ${res.status}`);
    }

    const data = await res.json() as DetectionResult;
    return data;
  } catch (err: unknown) {
    // Transparent fallback — UI stays functional even when backend is down
    const fallback = await mockDetection();
    return {
      ...fallback,
      error: err instanceof Error ? err.message : 'Backend unreachable',
    };
  }
}

export interface BackendStatus {
  reachable: boolean;
  configured: boolean;
  url: string;
  version?: string;
  uptime_seconds?: number;
}

export async function checkBackendHealth(): Promise<BackendStatus> {
  const status: BackendStatus = {
    reachable: false,
    configured: !NO_BACKEND_CONFIGURED,
    url: API_BASE_URL,
  };

  if (NO_BACKEND_CONFIGURED) return status;

  try {
    const res = await fetch(`${API_BASE_URL}/health`, {
      signal: AbortSignal.timeout(4000),
    });

    if (res.ok) {
      const body = await res.json() as { version?: string; uptime_seconds?: number };
      status.reachable = true;
      status.version = body.version;
      status.uptime_seconds = body.uptime_seconds;
    }
  } catch {
    // unreachable
  }

  return status;
}

// ── Mock simulation ───────────────────────────────────────────────────────────

const MOCK_POSITIONS: { fen: string }[] = [
  { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR' },
  { fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR' },
  { fen: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR' },
  { fen: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R' },
  { fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4PP2/8/PPPP2PP/RNBQKBNR' },
  { fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/4PP2/2N5/PPPP2PP/R1BQKBNR' },
  { fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQK2R' },
  { fen: '8/8/8/4k3/4P3/4K3/8/8' },
];

let mockIndex = 0;

function mockDetection(): Promise<DetectionResult> {
  return new Promise((resolve) => {
    const latency = 60 + Math.random() * 240;

    setTimeout(() => {
      const detected = Math.random() > 0.12;
      const confidence = detected ? 0.80 + Math.random() * 0.19 : 0.05 + Math.random() * 0.25;
      const pos = MOCK_POSITIONS[mockIndex % MOCK_POSITIONS.length];

      if (detected) mockIndex++;

      resolve({
        success: true,
        board_detected: detected,
        confidence: round(confidence),
        processing_time_ms: round(latency, 1),
        squares_detected: detected ? 64 : 0,
        fen: detected ? pos.fen : '',
        orientation: 'white_bottom',
        board_coordinates: detected
          ? { top_left: [42, 38], top_right: [598, 38], bottom_left: [42, 594], bottom_right: [598, 594] }
          : null,
        pieces: detected ? buildMockPieces(pos.fen) : [],
      });
    }, latency);
  });
}

function buildMockPieces(fen: string): SquareDetection[] {
  const pieceMap: Record<string, PieceName> = {
    P: 'white_pawn',   N: 'white_knight', B: 'white_bishop',
    R: 'white_rook',   Q: 'white_queen',  K: 'white_king',
    p: 'black_pawn',   n: 'black_knight', b: 'black_bishop',
    r: 'black_rook',   q: 'black_queen',  k: 'black_king',
  };

  const result: SquareDetection[] = [];
  const rows = fen.split(' ')[0].split('/');

  rows.forEach((row, rankIdx) => {
    let fileIdx = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) {
        fileIdx += parseInt(ch, 10);
      } else {
        const file = String.fromCharCode(97 + fileIdx);
        const rank = 8 - rankIdx;
        result.push({
          square: `${file}${rank}`,
          piece: pieceMap[ch] ?? 'empty',
          confidence: round(0.88 + Math.random() * 0.11),
        });
        fileIdx++;
      }
    }
  });

  return result;
}

function round(n: number, decimals = 3): number {
  const f = 10 ** decimals;
  return Math.round(n * f) / f;
}
