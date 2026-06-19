import { EyeOff, MonitorPlay } from 'lucide-react';
import type { CaptureStatus } from '../types';

interface LivePreviewProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  status: CaptureStatus;
}

export default function LivePreview({ videoRef, status }: LivePreviewProps) {
  const isActive = status === 'active';

  return (
    <div className="relative w-full aspect-video bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-2xl">
      <video
        ref={videoRef}
        muted
        playsInline
        className={`w-full h-full object-contain transition-opacity duration-500 ${isActive ? 'opacity-100' : 'opacity-0'}`}
      />

      {/* Idle / stopped overlay */}
      {!isActive && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-slate-950">
          {/* Grid pattern background */}
          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: 'linear-gradient(rgba(148,163,184,1) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,1) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />
          <div className="relative flex flex-col items-center gap-3 text-center px-6">
            <div className="w-16 h-16 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center">
              {status === 'stopped' ? (
                <EyeOff className="w-7 h-7 text-slate-500" />
              ) : (
                <MonitorPlay className="w-7 h-7 text-slate-500" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-400">
                {status === 'stopped' ? 'Capture Stopped' : 'No Active Capture'}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {status === 'stopped'
                  ? 'Click Start Capture to resume'
                  : 'Share your screen, a window, or a browser tab'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Live badge */}
      {isActive && (
        <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 bg-red-500 rounded-full shadow-lg shadow-red-500/30">
          <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          <span className="text-[10px] font-bold text-white uppercase tracking-widest">Live</span>
        </div>
      )}

      {/* Corner crosshair decorations */}
      {isActive && (
        <>
          <div className="absolute top-3 right-3 w-6 h-6 border-t-2 border-r-2 border-cyan-500/50 rounded-tr" />
          <div className="absolute bottom-3 left-3 w-6 h-6 border-b-2 border-l-2 border-cyan-500/50 rounded-bl" />
          <div className="absolute bottom-3 right-3 w-6 h-6 border-b-2 border-r-2 border-cyan-500/50 rounded-br" />
          <div className="absolute top-3 left-3 w-6 h-6 border-t-2 border-l-2 border-cyan-500/50 rounded-tl mt-8 ml-0" />
        </>
      )}

      {/* Scanning line */}
      {isActive && (
        <div className="absolute inset-x-0 h-px animate-scan pointer-events-none"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(34,211,238,0.4), transparent)' }}
        />
      )}
    </div>
  );
}
