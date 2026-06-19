import { useState, useRef, useCallback } from 'react';
import type { CaptureStatus } from '../types';

export interface ScreenCaptureState {
  status: CaptureStatus;
  stream: MediaStream | null;
  error: string | null;
}

export interface UseScreenCaptureReturn extends ScreenCaptureState {
  videoRef: React.RefObject<HTMLVideoElement>;
  startCapture: () => Promise<void>;
  stopCapture: () => void;
}

/**
 * Hook that manages navigator.mediaDevices.getDisplayMedia() screen sharing.
 * Returns a live video stream the caller can attach to a <video> element.
 */
export function useScreenCapture(): UseScreenCaptureReturn {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<ScreenCaptureState>({
    status: 'idle',
    stream: null,
    error: null,
  });

  const startCapture = useCallback(async () => {
    setState({ status: 'idle', stream: null, error: null });
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: { ideal: 30 }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      // Automatically transition to stopped when user ends sharing via browser UI
      stream.getVideoTracks()[0].addEventListener('ended', () => {
        setState({ status: 'stopped', stream: null, error: null });
      });

      setState({ status: 'active', stream, error: null });
    } catch (err: unknown) {
      const msg =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Screen share permission denied. Please allow screen sharing to continue.'
          : 'Failed to start screen capture. Please try again.';
      setState({ status: 'error', stream: null, error: msg });
    }
  }, []);

  const stopCapture = useCallback(() => {
    state.stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setState({ status: 'stopped', stream: null, error: null });
  }, [state.stream]);

  return { ...state, videoRef, startCapture, stopCapture };
}
