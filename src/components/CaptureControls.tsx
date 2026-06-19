import { Monitor, MonitorOff } from 'lucide-react';
import type { CaptureStatus } from '../types';

interface CaptureControlsProps {
  status: CaptureStatus;
  onStart: () => void;
  onStop: () => void;
  error: string | null;
}

const STATUS_LABEL: Record<CaptureStatus, string> = {
  idle: 'Ready',
  active: 'Live',
  stopped: 'Stopped',
  error: 'Error',
};

export default function CaptureControls({ status, onStart, onStop, error }: CaptureControlsProps) {
  const isActive = status === 'active';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 flex-wrap">
        {/* Status dot */}
        <div className="flex items-center gap-1.5">
          <div className={`w-2 h-2 rounded-full ${
            status === 'active' ? 'bg-emerald-400 animate-pulse' :
            status === 'error'  ? 'bg-red-400' : 'bg-slate-600'
          }`} />
          <span className={`text-xs font-medium ${
            status === 'active' ? 'text-emerald-400' :
            status === 'error'  ? 'text-red-400' : 'text-slate-500'
          }`}>{STATUS_LABEL[status]}</span>
        </div>

        <div className="w-px h-4 bg-slate-700" />

        {/* Buttons */}
        <button
          onClick={onStart}
          disabled={isActive}
          className={`
            flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold
            transition-all duration-200 shadow-lg
            ${!isActive
              ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-900 shadow-cyan-500/20 hover:scale-[1.02]'
              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }
          `}
        >
          <Monitor className="w-4 h-4" />
          Start Capture
        </button>

        <button
          onClick={onStop}
          disabled={!isActive}
          className={`
            flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold
            transition-all duration-200
            ${isActive
              ? 'bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 hover:border-red-400'
              : 'bg-slate-800 border border-slate-700 text-slate-600 cursor-not-allowed'
            }
          `}
        >
          <MonitorOff className="w-4 h-4" />
          Stop
        </button>
      </div>

      {error && (
        <div className="px-3 py-2 bg-red-500/10 border border-red-500/30 rounded-lg text-xs text-red-300">
          {error}
        </div>
      )}
    </div>
  );
}
