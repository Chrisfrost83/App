import type { NormalizedLandmark, NormalizedLandmarkSet } from '@/types/landmarks';
import { SMOOTHING } from '@/constants/thresholds';

/**
 * Per-landmark exponential moving average filter. Keeps low latency (no lag
 * buffer) while damping high-frequency jitter, which is what a live
 * assessment needs more than a heavily-lagged filter.
 */
export class LandmarkEmaFilter {
  private previous: NormalizedLandmarkSet | null = null;
  private readonly alpha: number;

  constructor(alpha: number = SMOOTHING.emaAlpha) {
    this.alpha = alpha;
  }

  reset(): void {
    this.previous = null;
  }

  apply(landmarks: NormalizedLandmarkSet): NormalizedLandmarkSet {
    if (!this.previous || this.previous.length !== landmarks.length) {
      this.previous = landmarks.map((l) => ({ ...l }));
      return this.previous;
    }

    const smoothed = landmarks.map((curr, i) => {
      const prev = this.previous![i];
      return smoothLandmark(prev, curr, this.alpha);
    });
    this.previous = smoothed;
    return smoothed;
  }
}

function smoothLandmark(prev: NormalizedLandmark, curr: NormalizedLandmark, alpha: number): NormalizedLandmark {
  return {
    x: alpha * curr.x + (1 - alpha) * prev.x,
    y: alpha * curr.y + (1 - alpha) * prev.y,
    z: alpha * curr.z + (1 - alpha) * prev.z,
    visibility: curr.visibility,
    presence: curr.presence,
  };
}
