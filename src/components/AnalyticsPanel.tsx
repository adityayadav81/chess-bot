import { BarChart3, Cpu, Timer, Target, TrendingUp, Zap } from 'lucide-react';
import { formatConfidence, formatLatency } from '../utils/chess';
import type { FrameStats } from '../types';

interface AnalyticsPanelProps {
  stats: FrameStats;
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  trend?: string;
  accent: string;
  bg: string;
}

function StatCard({ icon, label, value, sub, trend, accent, bg }: StatCardProps) {
  return (
    <div className={`glass-card p-4 space-y-3 border ${bg} relative overflow-hidden`}>
      {/* Background glow */}
      <div className={`absolute -top-4 -right-4 w-16 h-16 rounded-full ${accent} opacity-5 blur-xl`} />

      <div className="flex items-start justify-between">
        <span className="text-xs text-slate-500 uppercase tracking-wider leading-tight">{label}</span>
        <div className={`${accent} opacity-60`}>{icon}</div>
      </div>

      <div className={`text-2xl font-bold font-mono ${accent} leading-none`}>{value}</div>

      {(sub || trend) && (
        <div className="flex items-center justify-between text-xs text-slate-500">
          {sub && <span>{sub}</span>}
          {trend && (
            <span className="flex items-center gap-0.5 text-emerald-400">
              <TrendingUp className="w-3 h-3" />
              {trend}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export default function AnalyticsPanel({ stats }: AnalyticsPanelProps) {
  const n = stats.frames_processed;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <BarChart3 className="w-4 h-4 text-slate-400" />
        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Session Analytics</h3>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 2xl:grid-cols-3 gap-3">
        <StatCard
          icon={<Cpu className="w-4 h-4" />}
          label="Frames Processed"
          value={n.toLocaleString()}
          sub="total this session"
          accent="text-cyan-400"
          bg="border-cyan-500/10"
        />
        <StatCard
          icon={<Target className="w-4 h-4" />}
          label="Detection Rate"
          value={n > 0 ? formatConfidence(stats.detection_rate) : '--'}
          sub="boards found"
          accent="text-emerald-400"
          bg="border-emerald-500/10"
        />
        <StatCard
          icon={<Zap className="w-4 h-4" />}
          label="Avg Confidence"
          value={n > 0 ? formatConfidence(stats.avg_confidence) : '--'}
          sub="across detections"
          trend={n > 0 && stats.best_confidence > 0 ? `peak ${formatConfidence(stats.best_confidence)}` : undefined}
          accent="text-amber-400"
          bg="border-amber-500/10"
        />
        <StatCard
          icon={<Timer className="w-4 h-4" />}
          label="Avg Latency"
          value={n > 0 ? formatLatency(stats.avg_latency_ms) : '--'}
          sub="end-to-end"
          trend={n > 0 && stats.worst_latency_ms > 0 ? `max ${formatLatency(stats.worst_latency_ms)}` : undefined}
          accent="text-rose-400"
          bg="border-rose-500/10"
        />
      </div>
    </div>
  );
}
