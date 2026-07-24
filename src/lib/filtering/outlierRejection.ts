import type { NormalizedLandmarkSet } from '@/types/landmarks';
import { TRACKING_THRESHOLDS } from '@/constants/thresholds';

/**
 * Rejects a new landmark frame if too many landmarks jumped further than is
 * physically plausible in a single frame relative to the last accepted frame.
 * Returns true if the frame should be rejected (treated as a tracking glitch).
 */
export function isImplausibleJump(
  previous: NormalizedLandmarkSet,
  current: NormalizedLandmarkSet,
  maxJump: number = TRACKING_THRESHOLDS.maxPlausibleJumpPerFrame
): boolean {
  if (previous.length !== current.length) return false;
  let jumpCount = 0;
  for (let i = 0; i < current.length; i++) {
    const dx = current[i].x - previous[i].x;
    const dy = current[i].y - previous[i].y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxJump) jumpCount++;
  }
  // A single flailing landmark is plausible (fast arm movement); many at once is not.
  return jumpCount > current.length * 0.3;
}
