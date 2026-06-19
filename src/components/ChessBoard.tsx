import { parseFEN } from '../utils/chess';
import type { SquareDetection } from '../types';

const PIECE_UNICODE: Record<string, string> = {
  K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
};
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

interface ChessBoardProps {
  fen: string;
  pieces?: SquareDetection[];
  highlightSquares?: string[];
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = { sm: 'w-8 h-8 text-xl', md: 'w-10 h-10 text-2xl', lg: 'w-12 h-12 text-3xl' };

export default function ChessBoard({
  fen,
  pieces = [],
  highlightSquares = [],
  size = 'md',
}: ChessBoardProps) {
  const board = parseFEN(fen);
  const sq = SIZE_MAP[size];

  // Build confidence map for piece overlay tooltips
  const confidenceMap: Record<string, number> = {};
  pieces.forEach((p) => {
    if (p.piece !== 'empty') confidenceMap[p.square] = p.confidence;
  });

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <div className="flex gap-1 items-start">
        {/* Rank labels */}
        <div className="flex flex-col">
          {RANKS.map((r) => (
            <div key={r} className={`${sq} flex items-center justify-center text-xs text-slate-500 font-mono`}>
              {r}
            </div>
          ))}
        </div>

        {/* Board */}
        <div
          className="grid border-2 border-slate-600 rounded-lg overflow-hidden shadow-2xl shadow-black/60"
          style={{ gridTemplateColumns: 'repeat(8, 1fr)' }}
        >
          {board.map((row, rankIdx) =>
            row.map((piece, fileIdx) => {
              const isLight = (rankIdx + fileIdx) % 2 === 0;
              const sqName = `${FILES[fileIdx]}${8 - rankIdx}`;
              const isHighlighted = highlightSquares.includes(sqName);
              const conf = confidenceMap[sqName];

              return (
                <div
                  key={`${rankIdx}-${fileIdx}`}
                  title={conf !== undefined ? `${sqName} — ${(conf * 100).toFixed(0)}%` : sqName}
                  className={`
                    ${sq} flex items-center justify-center relative group cursor-default
                    ${isLight ? 'bg-[#f0d9b5]' : 'bg-[#b58863]'}
                    ${isHighlighted ? 'ring-2 ring-inset ring-cyan-400' : ''}
                    transition-colors duration-300
                  `}
                >
                  {piece && (
                    <span
                      className={`
                        leading-none transition-transform duration-300 group-hover:scale-110
                        ${piece.color === 'w'
                          ? 'text-white'
                          : 'text-gray-900'}
                      `}
                      style={{
                        filter: piece.color === 'w'
                          ? 'drop-shadow(0 1px 3px rgba(0,0,0,0.9))'
                          : 'drop-shadow(0 1px 1px rgba(255,255,255,0.4))',
                      }}
                    >
                      {PIECE_UNICODE[piece.type]}
                    </span>
                  )}

                  {/* Confidence micro-dot */}
                  {conf !== undefined && (
                    <div
                      className={`absolute bottom-0.5 right-0.5 w-1.5 h-1.5 rounded-full
                        ${conf > 0.9 ? 'bg-emerald-400' : conf > 0.75 ? 'bg-amber-400' : 'bg-red-400'}`}
                    />
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* File labels */}
      <div className="flex gap-1 ml-6">
        {FILES.map((f) => (
          <div key={f} className={`${sq} flex items-center justify-center text-xs text-slate-500 font-mono`}>
            {f}
          </div>
        ))}
      </div>
    </div>
  );
}
