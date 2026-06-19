import { Cloud, CloudOff, FlaskConical, CheckCircle2, AlertTriangle, Loader2, ExternalLink } from 'lucide-react';
import type { BackendHealthState, BackendMode } from '../types';

interface BackendStatusBarProps {
  health: BackendHealthState;
  mode: BackendMode;
  onToggle: () => void;
}

export default function BackendStatusBar({ health, mode, onToggle }: BackendStatusBarProps) {
  const isLive = mode === 'live';
  const isChecking = !health.checked;

  return (
    <div className={`w-full border-b px-4 sm:px-6 py-2 flex items-center gap-3 flex-wrap text-xs ${
      isChecking    ? 'bg-slate-900 border-slate-800' :
      isLive        ? 'bg-emerald-950/40 border-emerald-900/40' :
      health.configured ? 'bg-red-950/30 border-red-900/30' :
                         'bg-amber-950/30 border-amber-900/30'
    }`}>
      {/* Status icon */}
      <div className="flex items-center gap-2">
        {isChecking ? (
          <Loader2 className="w-3.5 h-3.5 text-slate-500 animate-spin" />
        ) : isLive ? (
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
        ) : health.configured ? (
          <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
        ) : (
          <FlaskConical className="w-3.5 h-3.5 text-amber-400" />
        )}

        <span className={
          isChecking ? 'text-slate-500' :
          isLive     ? 'text-emerald-300 font-medium' :
          health.configured ? 'text-red-300 font-medium' :
                             'text-amber-300 font-medium'
        }>
          {isChecking
            ? 'Checking backend…'
            : isLive
            ? `Connected to cloud backend${health.version ? ` v${health.version}` : ''}`
            : health.configured
            ? `Backend unreachable — using mock data (${health.url})`
            : 'No backend configured — using mock data'
          }
        </span>
      </div>

      {/* Uptime */}
      {isLive && health.uptime_seconds !== undefined && (
        <span className="text-emerald-600 font-mono">
          uptime {formatUptime(health.uptime_seconds)}
        </span>
      )}

      {/* URL pill */}
      {health.configured && (
        <span className="hidden sm:flex items-center gap-1 text-slate-600 font-mono truncate max-w-[260px]">
          <Cloud className="w-3 h-3 shrink-0" />
          {health.url}
        </span>
      )}

      {/* Spacer */}
      <div className="flex-1" />

      {/* Toggle mock/live */}
      <div className="flex items-center gap-2">
        {!health.configured && (
          <a
            href="#deployment"
            className="flex items-center gap-1 text-amber-400 hover:text-amber-300 transition-colors"
          >
            <ExternalLink className="w-3 h-3" />
            Deploy backend
          </a>
        )}
        <button
          onClick={onToggle}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-medium transition-all
            ${isLive
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
              : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
            }`}
        >
          {isLive
            ? <><Cloud className="w-3 h-3" /> Live API</>
            : <><CloudOff className="w-3 h-3" /> Mock Mode</>
          }
        </button>
      </div>
    </div>
  );
}

function formatUptime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}
