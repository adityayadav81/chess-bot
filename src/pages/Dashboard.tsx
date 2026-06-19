import { useCallback, useState } from 'react';
import { ScanLine, Grid3X3, ListChecks, Info } from 'lucide-react';
import { useScreenCapture } from '../hooks/useScreenCapture';
import { useFrameProcessor } from '../hooks/useFrameProcessor';
import { useChessDetection } from '../hooks/useChessDetection';
import Header from '../components/Header';
import BackendStatusBar from '../components/BackendStatusBar';
import LivePreview from '../components/LivePreview';
import CaptureControls from '../components/CaptureControls';
import DetectionStatus from '../components/DetectionStatus';
import FENPanel from '../components/FENPanel';
import ChessBoard from '../components/ChessBoard';
import AnalyticsPanel from '../components/AnalyticsPanel';
import PiecesTable from '../components/PiecesTable';
import PipelineStatus from '../components/PipelineStatus';

type Tab = 'board' | 'pieces' | 'pipeline';

const STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('board');

  const { status, stream, error, videoRef, startCapture, stopCapture } = useScreenCapture();
  const { canvasRef, captureFrame } = useFrameProcessor();

  const captureFrameFromVideo = useCallback((): string | null => {
    if (!videoRef.current) return null;
    return captureFrame(videoRef.current);
  }, [captureFrame, videoRef]);

  const isActive = status === 'active';
  const {
    result, stats, isProcessing,
    backendMode, backendHealth,
    toggleBackendMode, manualTrigger,
  } = useChessDetection(isActive, captureFrameFromVideo);

  const currentFen = result?.board_detected ? result.fen : '';
  const pieces = result?.pieces ?? [];

  const tabs: { id: Tab; icon: React.ReactNode; label: string }[] = [
    { id: 'board',    icon: <Grid3X3 className="w-3.5 h-3.5" />,   label: 'Board' },
    { id: 'pieces',   icon: <ListChecks className="w-3.5 h-3.5" />, label: `Pieces (${pieces.length})` },
    { id: 'pipeline', icon: <ScanLine className="w-3.5 h-3.5" />,   label: 'Pipeline' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Header />

      {/* Cloud connection status banner */}
      <BackendStatusBar
        health={backendHealth}
        mode={backendMode}
        onToggle={toggleBackendMode}
      />

      {/* Hidden capture canvas */}
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

      <main className="flex-1 max-w-screen-2xl mx-auto w-full px-4 sm:px-6 py-6 space-y-6">

        {/* Page header */}
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">Detection Dashboard</h2>
            <p className="text-slate-500 text-xs mt-0.5">
              Share your screen · Detect a chessboard · Generate FEN in real time
            </p>
          </div>
          <CaptureControls
            status={status}
            onStart={startCapture}
            onStop={stopCapture}
            error={error}
          />
        </div>

        {/* ─── Main grid ───────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">

          {/* Left col — preview + analytics */}
          <div className="xl:col-span-3 space-y-5">
            <div className="glass-card p-4 space-y-3">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Screen Capture</h3>
                {stream && (
                  <span className="ml-auto text-[10px] text-slate-600 font-mono">
                    {stream.getVideoTracks()[0]?.label?.slice(0, 40) ?? 'screen'}
                  </span>
                )}
              </div>
              <LivePreview videoRef={videoRef} status={status} />
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-700">
                <span>• 1 frame/second</span>
                <span>• JPEG 85%</span>
                <span>• POST /api/detect-board</span>
                <span>• OpenCV perspective warp</span>
              </div>
            </div>

            <AnalyticsPanel stats={stats} />
          </div>

          {/* Right col — status + FEN + tabs */}
          <div className="xl:col-span-2 space-y-4">
            <DetectionStatus result={result} isProcessing={isProcessing} />
            <FENPanel fen={currentFen} onRefresh={manualTrigger} isProcessing={isProcessing} />

            <div className="glass-card overflow-hidden">
              <div className="flex border-b border-slate-800">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`
                      flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-medium
                      transition-colors duration-150
                      ${activeTab === t.id
                        ? 'text-cyan-400 border-b-2 border-cyan-500 bg-cyan-500/5'
                        : 'text-slate-500 hover:text-slate-300 border-b-2 border-transparent'
                      }
                    `}
                  >
                    {t.icon} {t.label}
                  </button>
                ))}
              </div>

              <div className="p-4">
                {activeTab === 'board' && (
                  <div className="flex flex-col items-center gap-3">
                    <ChessBoard fen={currentFen || STARTING_FEN} pieces={pieces} size="sm" />
                    {!currentFen && (
                      <p className="text-[10px] text-slate-600 text-center">
                        Showing starting position — waiting for detection
                      </p>
                    )}
                    {result?.orientation && result.board_detected && (
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                        <Info className="w-3 h-3" />
                        Orientation: {result.orientation.replace('_', ' ')}
                      </div>
                    )}
                  </div>
                )}
                {activeTab === 'pieces' && <PiecesTable pieces={pieces} />}
                {activeTab === 'pipeline' && (
                  <PipelineStatus
                    isProcessing={isProcessing}
                    detected={result?.board_detected ?? false}
                    framesProcessed={stats.frames_processed}
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ─── Deployment guide section ────────────────────────────────── */}
        <div id="deployment" className="glass-card p-5 space-y-5">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
            Cloud Deployment
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Railway */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-violet-600 flex items-center justify-center text-white text-[10px] font-bold">R</div>
                <h4 className="text-sm font-semibold text-slate-200">Railway</h4>
              </div>
              <ol className="space-y-1.5 text-xs text-slate-400 list-none">
                {[
                  'Push the /backend folder to a GitHub repo',
                  'Create a new project on railway.app',
                  'Connect the repository — Railway auto-detects nixpacks.toml',
                  'Set ALLOWED_ORIGINS to your frontend URL',
                  'Copy the Railway URL → set as VITE_API_URL in your frontend',
                ].map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-cyan-600 font-mono shrink-0">{i + 1}.</span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            {/* Render */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-teal-600 flex items-center justify-center text-white text-[10px] font-bold">R</div>
                <h4 className="text-sm font-semibold text-slate-200">Render</h4>
              </div>
              <ol className="space-y-1.5 text-xs text-slate-400 list-none">
                {[
                  'Push the /backend folder to a GitHub repo',
                  'Create a new Web Service on render.com',
                  'Set Root Directory to /backend',
                  'Build: pip install -r requirements.txt',
                  'Start: uvicorn main:app --host 0.0.0.0 --port $PORT',
                  'Set ALLOWED_ORIGINS env var to your frontend URL',
                ].map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-cyan-600 font-mono shrink-0">{i + 1}.</span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4">
            <p className="text-xs text-slate-500 leading-relaxed">
              Once deployed, users only need to open the website — no Python, OpenCV, Node.js, or terminal required.
              The frontend automatically detects whether the backend is reachable and switches between live and mock mode.
            </p>
          </div>
        </div>

        {/* ─── Architecture cards ──────────────────────────────────────── */}
        <div className="glass-card p-5">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">
            System Architecture
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                step: '01', title: 'Screen Capture API',
                desc: 'navigator.mediaDevices.getDisplayMedia() captures any browser tab, window, or full screen as a MediaStream.',
                badge: 'Browser API',
              },
              {
                step: '02', title: 'Frame Extraction',
                desc: 'Each second, a frame is drawn to a hidden HTMLCanvasElement and serialized as a base64 JPEG.',
                badge: 'Canvas API',
              },
              {
                step: '03', title: 'Cloud OpenCV',
                desc: 'FastAPI on Railway/Render receives the image, runs Canny edge detection, finds the board contour, and applies a perspective transform.',
                badge: 'Python + OpenCV',
              },
              {
                step: '04', title: 'FEN Generation',
                desc: 'Each of 64 squares is classified by brightness, contour, and shape. The board matrix is encoded to standard FEN notation.',
                badge: 'Custom CV Pipeline',
              },
            ].map((card) => (
              <div key={card.step} className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-cyan-500/70">{card.step}</span>
                  <div className="h-px flex-1 bg-slate-800" />
                  <span className="text-[9px] font-medium text-slate-600 bg-slate-800 px-2 py-0.5 rounded-full">
                    {card.badge}
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-slate-200">{card.title}</h4>
                <p className="text-xs text-slate-500 leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>

      </main>
    </div>
  );
}
