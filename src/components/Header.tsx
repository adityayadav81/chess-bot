import { Brain, Github } from 'lucide-react';

export default function Header() {
  return (
    <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-xl sticky top-0 z-50">
      <div className="max-w-screen-2xl mx-auto px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 via-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-500/30">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-tight leading-tight">
              Chess<span className="text-cyan-400">Vision</span>{' '}
              <span className="text-slate-400 font-medium">AI</span>
            </h1>
            <p className="text-[10px] text-slate-600 leading-none tracking-wide">
              Real-Time Chessboard Detection
            </p>
          </div>
        </div>

        <nav className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/60 border border-slate-700 rounded-full text-xs text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 inline-block" />
            FastAPI + OpenCV
          </div>
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 text-slate-600 hover:text-slate-300 transition-colors rounded-lg hover:bg-slate-800"
          >
            <Github className="w-5 h-5" />
          </a>
        </nav>
      </div>
    </header>
  );
}
