import { useRef, useCallback } from 'react';
import { canvasToBase64 } from '../utils/chess';

export interface UseFrameProcessorReturn {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  captureFrame: (video: HTMLVideoElement) => string | null;
}

/**
 * Hook that owns a hidden canvas used to extract frames from a video element.
 * captureFrame() draws the current video frame and returns a base64 JPEG string.
 */
export function useFrameProcessor(): UseFrameProcessorReturn {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const captureFrame = useCallback((video: HTMLVideoElement): string | null => {
    const canvas = canvasRef.current;
    if (!canvas || !video.videoWidth) return null;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvasToBase64(canvas);
  }, []);

  return { canvasRef, captureFrame };
}
