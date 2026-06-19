import { useState } from 'react';
import { Copy, Check, RefreshCw, ShieldCheck, AlertCircle } from 'lucide-react';
import { validateFEN } from '../utils/chess';

interface FENPanelProps {
  fen: string;
  onRefresh: () => void;
  isProcessing: boolean;
}

export default function FENPanel({ fen, onRefresh, isProcessing }: FENPanelProps) {
  const [copied, setCopied] = useState(false);
  const valid = validateFEN(fen);
  const hasFen = Boolean(fen);

  const handleCopy = async () => {
    if (!fen) return;
    await navigator.clipboard.writeText(fen);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="glass-card p-5 space-y-4">
      <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">FEN String</h3>

      {/* FEN display */}
      <div className="relative group">
        <div className="bg-slate-950 border border-slate-700 rounded-xl p-4 min-h-[60px] flex items-center">
          <code className={`text-sm font-mono break-all leading-relaxed ${hasFen ? 'text-cyan-300' : 'text-slate-600'}`}>
            {hasFen ? fen : 'Waiting for board detection…'}
          </code>
        </div>
      </div>

      {/* Validation badge */}
      {hasFen && (
        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs border ${
          valid
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300'
            : 'bg-red-500/10 border-red-500/20 text-red-300'
        }`}>
          {valid
            ? <ShieldCheck className="w-3.5 h-3.5" />
            : <AlertCircle className="w-3.5 h-3.5" />
          }
          {valid ? 'Valid FEN — 8 ranks, proper notation' : 'FEN validation warning'}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={handleCopy}
          disabled={!hasFen}
          className={`
            flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold
            transition-all duration-200
            ${hasFen
              ? 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 hover:border-cyan-400 hover:scale-[1.02]'
              : 'bg-slate-800 border border-slate-700 text-slate-600 cursor-not-allowed'
            }
          `}
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied!' : 'Copy FEN'}
        </button>

        <button
          onClick={onRefresh}
          disabled={isProcessing}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold
            bg-slate-700/50 border border-slate-600 text-slate-300
            hover:bg-slate-700 hover:border-slate-500 hover:scale-[1.02]
            transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isProcessing ? 'animate-spin' : ''}`} />
          Re-analyze
        </button>
      </div>
    </div>
  );
}
