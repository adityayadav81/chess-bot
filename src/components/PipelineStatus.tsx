import { CheckCircle2, Circle, Loader2 } from 'lucide-react';

const PIPELINE_STEPS = [
  { id: 1, label: 'Decode Base64 image' },
  { id: 2, label: 'Convert to OpenCV array' },
  { id: 3, label: 'Grayscale + blur filter' },
  { id: 4, label: 'Canny edge detection' },
  { id: 5, label: 'Contour detection' },
  { id: 6, label: 'Perspective transform' },
  { id: 7, label: 'Extract 64 squares' },
  { id: 8, label: 'Classify each piece' },
  { id: 9, label: 'Generate FEN string' },
];

interface PipelineStatusProps {
  isProcessing: boolean;
  detected: boolean;
  framesProcessed: number;
}

export default function PipelineStatus({ isProcessing, detected, framesProcessed }: PipelineStatusProps) {
  const hasRun = framesProcessed > 0 || isProcessing;
  const activeStep = isProcessing ? Math.floor(Math.random() * 7) + 1 : 0;

  return (
    <div className="glass-card p-5 space-y-3">
      <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-widest">CV Pipeline</h3>

      <div className="space-y-1.5">
        {PIPELINE_STEPS.map((step, i) => {
          const isDone = hasRun && !isProcessing && i < PIPELINE_STEPS.length;
          const isActive = isProcessing && step.id === activeStep;
          const isSuccess = isDone && detected;

          return (
            <div key={step.id} className="flex items-center gap-2.5">
              <div className="shrink-0">
                {isActive
                  ? <Loader2 className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                  : isSuccess
                  ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  : isDone
                  ? <CheckCircle2 className="w-3.5 h-3.5 text-slate-600" />
                  : <Circle className="w-3.5 h-3.5 text-slate-700" />
                }
              </div>
              <span className={`text-xs font-mono ${
                isActive ? 'text-cyan-300' :
                isSuccess ? 'text-slate-300' :
                isDone ? 'text-slate-500' :
                'text-slate-700'
              }`}>
                {step.id.toString().padStart(2, '0')}. {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
