import { Button } from './Button';
import type { UseCameraResult } from '@/hooks/useCamera';

interface PerformanceWarningProps {
  camera: UseCameraResult;
}

/**
 * Surfaced when sustained low frame rate / high inference latency is
 * detected (see usePoseTracking's lowPerformance + LowPerformanceDetector).
 * Offers a manual, user-initiated way to reduce camera resolution rather
 * than silently degrading assessment reliability (spec section 20).
 */
export function PerformanceWarning({ camera }: PerformanceWarningProps) {
  return (
    <div role="status" className="rounded-xl border-2 border-amber-500 bg-amber-950/40 p-4 text-lg text-amber-100">
      <p>
        <span className="font-bold">Performance: </span>
        Tracking is running slower than ideal on this device. Timing measurements may be less reliable. Try closing
        other apps or browser tabs, improving lighting, or reducing camera quality below.
      </p>
      {camera.quality === 'standard' ? (
        <Button size="md" variant="secondary" className="mt-3" onClick={() => camera.requestLowerQuality()}>
          Reduce camera quality
        </Button>
      ) : (
        <p className="mt-3 text-amber-300">Camera quality has been reduced to improve performance.</p>
      )}
    </div>
  );
}
