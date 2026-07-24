import type { Point2D } from './vectors';

/**
 * Approximate total path length travelled by a tracked point across a sequence
 * of normalised-image-space samples. This is an image-space proxy, not a
 * calibrated physical sway-path length.
 */
export function swayPathLength(points: Point2D[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return total;
}

/** Medial-lateral (horizontal, x-axis) sway range across a sequence of points. */
export function medialLateralSwayRange(points: Point2D[]): number {
  if (points.length === 0) return 0;
  const xs = points.map((p) => p.x);
  return Math.max(...xs) - Math.min(...xs);
}

/**
 * Anterior-posterior sway range approximation. In a front-facing camera view
 * this is only weakly observable (depth), so callers should label results as
 * experimental unless a side-on camera angle is confirmed.
 */
export function anteriorPosteriorSwayRange(points: Point2D[]): number {
  if (points.length === 0) return 0;
  const ys = points.map((p) => p.y);
  return Math.max(...ys) - Math.min(...ys);
}

export function swayVelocity(pathLength: number, durationMs: number): number | null {
  if (durationMs <= 0) return null;
  return pathLength / (durationMs / 1000);
}
