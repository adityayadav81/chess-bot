import type { SquareDetection } from '../types';

const PIECE_ICONS: Record<string, string> = {
  white_pawn: '♙', white_knight: '♘', white_bishop: '♗',
  white_rook: '♖', white_queen: '♕', white_king: '♔',
  black_pawn: '♟', black_knight: '♞', black_bishop: '♝',
  black_rook: '♜', black_queen: '♛', black_king: '♚',
};

const PIECE_LABEL: Record<string, string> = {
  white_pawn: 'Pawn', white_knight: 'Knight', white_bishop: 'Bishop',
  white_rook: 'Rook', white_queen: 'Queen', white_king: 'King',
  black_pawn: 'Pawn', black_knight: 'Knight', black_bishop: 'Bishop',
  black_rook: 'Rook', black_queen: 'Queen', black_king: 'King',
};

interface PiecesTableProps {
  pieces: SquareDetection[];
}

export default function PiecesTable({ pieces }: PiecesTableProps) {
  const occupied = pieces.filter((p) => p.piece !== 'empty');

  if (occupied.length === 0) {
    return (
      <div className="text-center text-sm text-slate-600 py-6">No pieces detected yet</div>
    );
  }

  const white = occupied.filter((p) => p.piece.startsWith('white'));
  const black = occupied.filter((p) => p.piece.startsWith('black'));

  return (
    <div className="space-y-4">
      {[{ label: 'White Pieces', list: white, color: 'text-slate-100' },
        { label: 'Black Pieces', list: black, color: 'text-slate-400' }].map(({ label, list, color }) => (
        <div key={label}>
          <p className="text-xs text-slate-500 font-medium mb-2">{label} ({list.length})</p>
          <div className="grid grid-cols-3 gap-1.5">
            {list.map((p) => (
              <div
                key={p.square}
                className="flex items-center gap-1.5 bg-slate-800/60 border border-slate-700/60 rounded-lg px-2 py-1.5"
                title={`${p.square}: ${p.piece} — ${(p.confidence * 100).toFixed(0)}%`}
              >
                <span className={`text-base leading-none ${color}`}>{PIECE_ICONS[p.piece]}</span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold text-slate-300 uppercase font-mono">{p.square}</p>
                  <p className="text-[9px] text-slate-500 truncate">{PIECE_LABEL[p.piece]}</p>
                </div>
                <div
                  className={`ml-auto w-1 h-6 rounded-full ${
                    p.confidence > 0.9 ? 'bg-emerald-500' :
                    p.confidence > 0.75 ? 'bg-amber-500' : 'bg-red-500'
                  } opacity-70`}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
