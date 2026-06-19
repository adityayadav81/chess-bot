import { CheckCircle2, XCircle, Loader2, Clock, Crosshair, LayoutGrid } from 'lucide-react';
import { formatConfidence, formatTimestamp, formatLatency } from '../utils/chess';
import type { DetectionResult } from '../types';

interface DetectionStatusProps {
  result: DetectionResult | null;
  isProcessing: boolean;
}

export default function DetectionStatus({ result, isProcessing }: DetectionStatusProps) {
  const detected = result?.board_detected ?? false;
  const confidence = result?.confidence ?? 0;
  const latency = result?.processing_time_ms ?? 0;
  const squares = result?.squares_detected ?? 0;
  const orientation = result?.orientation ?? 'unknown';

  const confidenceColor =
    confidence > 0.85 ? 'text-emerald-400' :
    confidence > 0.6  ? 'text-amber-400'   : 'text-red-400';

  const barColor =
    confidence > 0.85
      ? 'from-emerald-500 to-cyan-500'
      : confidence > 0.6
      ? 'from-amber-500 to-emerald-400'
      : 'from-red-500 to-amber-400';

  return (
    <div className="glass-card p-5 space-y-4">
      <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Detection Status</h3>

      {/* Main status pill */}
      <div className={`
        flex items-center gap-3 px-4 py-3 rounded-xl border
        ${detected
          ? 'bg-emerald-500/10 border-emerald-500/20'
          : 'bg-slate-800/60 border-slate-700'}
      `}>
        {isProcessing
          ? <Loader2 className="w-5 h-5 text-cyan-400 animate-spin shrink-0" />
          : detected
          ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          : <XCircle className="w-5 h-5 text-slate-500 shrink-0" />
        }
        <div>
          <p className={`text-sm font-semibold ${detected ? 'text-emerald-300' : 'text-slate-400'}`}>
            {isProcessing ? 'Analyzing frame…' : detected ? 'Chessboard Detected' : 'No Board Found'}
          </p>
          {result && !isProcessing && (
            <p className="text-xs text-slate-500 mt-0.5">
              {detected ? `${squares} squares — ${orientation.replace('_', ' ')}` : 'Searching for board contour'}
            </p>
          )}
        </div>
      </div>

      {/* Confidence bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-slate-500 flex items-center gap-1.5">
            <Crosshair className="w-3 h-3" /> Confidence
          </span>
          <span className={`font-mono font-semibold ${confidenceColor}`}>
            {result ? formatConfidence(confidence) : '--'}
          </span>
        </div>
        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${barColor} transition-all duration-700 ease-out`}
            style={{ width: result ? `${confidence * 100}%` : '0%' }}
          />
        </div>
      </div>

      {/* Meta row */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="flex items-center gap-1.5 text-slate-500">
          <Clock className="w-3 h-3" />
          <span>Latency: <span className="text-slate-300 font-mono">{result ? formatLatency(latency) : '--'}</span></span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-500">
          <LayoutGrid className="w-3 h-3" />
          <span>Squares: <span className="text-slate-300 font-mono">{result ? squares : '--'}</span></span>
        </div>
      </div>

      {/* Last processed */}
      <div className="text-xs text-slate-600 flex items-center gap-1.5 border-t border-slate-800 pt-3">
        <Clock className="w-3 h-3" />
        Last update: <span className="text-slate-400 font-mono">{formatTimestamp(result?.success ? new Date() : null)}</span>
      </div>
    </div>
  );
}
