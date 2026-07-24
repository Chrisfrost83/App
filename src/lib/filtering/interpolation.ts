import type { NormalizedLandmarkSet } from '@/types/landmarks';
import { TRACKING_THRESHOLDS } from '@/constants/thresholds';

/**
 * Tracks consecutive missing/invalid frames and decides whether it is still
 * safe to hold over the last good landmark set (short-gap interpolation) or
 * whether the gap has become too long to trust.
 */
export class GapInterpolator {
  private lastGood: NormalizedLandmarkSet | null = null;
  private gapFrames = 0;

  reset(): void {
    this.lastGood = null;
    this.gapFrames = 0;
  }

  /**
   * Call once per frame. Pass `null` when the current frame has no valid
   * detection. Returns the landmarks to use (possibly interpolated) and
   * whether the returned data is interpolated / whether the gap is too long
   * to trust for movement-event decisions.
   */
  process(current: NormalizedLandmarkSet | null): {
    landmarks: NormalizedLandmarkSet | null;
    interpolated: boolean;
    gapTooLongForEvents: boolean;
  } {
    if (current) {
      this.lastGood = current;
      this.gapFrames = 0;
      return { landmarks: current, interpolated: false, gapTooLongForEvents: false };
    }

    this.gapFrames += 1;
    const withinGap = this.gapFrames <= TRACKING_THRESHOLDS.maxInterpolationGapFrames;
    if (withinGap && this.lastGood) {
      return { landmarks: this.lastGood, interpolated: true, gapTooLongForEvents: false };
    }

    return { landmarks: null, interpolated: false, gapTooLongForEvents: true };
  }
}
