import { useState, useEffect, useRef, useCallback } from 'react';
import {
  detectBoard,
  checkBackendHealth,
  setUseMock,
  getUseMock,
  isBackendConfigured,
} from '../services/api';
import type { DetectionResult, FrameStats, BackendMode, BackendHealthState } from '../types';

const FRAME_INTERVAL_MS = 1000;

export interface UseChessDetectionReturn {
  result: DetectionResult | null;
  stats: FrameStats;
  isProcessing: boolean;
  backendMode: BackendMode;
  backendHealth: BackendHealthState;
  toggleBackendMode: () => void;
  manualTrigger: () => void;
}

/**
 * Drives the periodic frame → cloud API → FEN pipeline.
 * On mount, probes the configured backend URL (VITE_API_URL).
 * Falls back to mock mode when the backend is unreachable or not configured.
 */
export function useChessDetection(
  active: boolean,
  captureFrame: () => string | null
): UseChessDetectionReturn {
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [backendMode, setBackendMode] = useState<BackendMode>(
    isBackendConfigured() ? 'live' : 'mock'
  );
  const [backendHealth, setBackendHealth] = useState<BackendHealthState>({
    checked: false,
    reachable: false,
    configured: isBackendConfigured(),
    url: (import.meta.env.VITE_API_URL as string | undefined)?.trim() || 'http://localhost:8000',
  });

  const statsRef = useRef<FrameStats>({
    frames_processed: 0,
    avg_confidence: 0,
    avg_latency_ms: 0,
    detection_rate: 0,
    last_processed_at: null,
    best_confidence: 0,
    worst_latency_ms: 0,
  });
  const [stats, setStats] = useState<FrameStats>(statsRef.current);
  const totalDetected = useRef(0);

  // Probe backend health on mount
  useEffect(() => {
    checkBackendHealth().then((status) => {
      const health: BackendHealthState = {
        checked: true,
        reachable: status.reachable,
        configured: status.configured,
        url: status.url,
        version: status.version,
        uptime_seconds: status.uptime_seconds,
      };
      setBackendHealth(health);

      if (status.reachable) {
        setUseMock(false);
        setBackendMode('live');
      } else {
        setUseMock(true);
        setBackendMode('mock');
      }
    });
  }, []);

  const toggleBackendMode = useCallback(() => {
    const next = !getUseMock();
    setUseMock(!next);
    setBackendMode(next ? 'live' : 'mock');
  }, []);

  const processFrame = useCallback(async () => {
    const base64 = captureFrame();
    if (!base64) return;

    setIsProcessing(true);
    const wallStart = performance.now();

    try {
      const res = await detectBoard({ image: base64 });
      const elapsed = performance.now() - wallStart;
      const s = statsRef.current;

      s.frames_processed += 1;
      if (res.board_detected) totalDetected.current += 1;

      const n = s.frames_processed;
      s.avg_confidence = (s.avg_confidence * (n - 1) + res.confidence) / n;
      s.avg_latency_ms = (s.avg_latency_ms * (n - 1) + elapsed) / n;
      s.detection_rate = totalDetected.current / n;
      s.last_processed_at = new Date();
      if (res.confidence > s.best_confidence) s.best_confidence = res.confidence;
      if (elapsed > s.worst_latency_ms) s.worst_latency_ms = elapsed;

      // If backend fell back to mock due to error, reflect that in mode
      if (res.error && backendMode === 'live') {
        setBackendMode('mock');
      }

      setResult(res);
      setStats({ ...s });
    } finally {
      setIsProcessing(false);
    }
  }, [captureFrame, backendMode]);

  useEffect(() => {
    if (!active) return;
    const id = setInterval(processFrame, FRAME_INTERVAL_MS);
    return () => clearInterval(id);
  }, [active, processFrame]);

  return {
    result,
    stats,
    isProcessing,
    backendMode,
    backendHealth,
    toggleBackendMode,
    manualTrigger: processFrame,
  };
}
