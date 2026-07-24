import type { Point2D } from './vectors';

export interface TimedSample<T = number> {
  t: number;
  value: T;
}

/** Instantaneous velocity between two timed scalar samples (units per second). */
export function velocity(prev: TimedSample, curr: TimedSample): number | null {
  const dt = (curr.t - prev.t) / 1000;
  if (dt <= 0) return null;
  return (curr.value - prev.value) / dt;
}

/** Instantaneous 2D speed between two timed points (units per second). */
export function velocity2D(prev: TimedSample<Point2D>, curr: TimedSample<Point2D>): number | null {
  const dt = (curr.t - prev.t) / 1000;
  if (dt <= 0) return null;
  const dist = Math.hypot(curr.value.x - prev.value.x, curr.value.y - prev.value.y);
  return dist / dt;
}

export function angularVelocity(prevAngleDeg: number, currAngleDeg: number, dtMs: number): number | null {
  const dt = dtMs / 1000;
  if (dt <= 0) return null;
  return (currAngleDeg - prevAngleDeg) / dt;
}

/** Estimated acceleration from three evenly-ish spaced velocity samples (units per second^2). */
export function acceleration(prevVelocity: TimedSample, currVelocity: TimedSample): number | null {
  const dt = (currVelocity.t - prevVelocity.t) / 1000;
  if (dt <= 0) return null;
  return (currVelocity.value - prevVelocity.value) / dt;
}

/** Detects a sign change (direction reversal) between two consecutive velocity values. */
export function isDirectionalChange(prevVelocity: number, currVelocity: number, deadband = 0): boolean {
  if (Math.abs(prevVelocity) <= deadband || Math.abs(currVelocity) <= deadband) return false;
  return Math.sign(prevVelocity) !== Math.sign(currVelocity);
}

/** Finds local maxima in a scalar time series (simple 3-point comparison), returning sample indexes. */
export function findPeaks(values: number[], minProminence = 0): number[] {
  const peaks: number[] = [];
  for (let i = 1; i < values.length - 1; i++) {
    if (values[i] > values[i - 1] && values[i] > values[i + 1]) {
      const prominence = Math.min(values[i] - values[i - 1], values[i] - values[i + 1]);
      if (prominence >= minProminence) peaks.push(i);
    }
  }
  return peaks;
}

/** Finds local minima in a scalar time series (simple 3-point comparison), returning sample indexes. */
export function findMinima(values: number[], minProminence = 0): number[] {
  const negated = values.map((v) => -v);
  return findPeaks(negated, minProminence);
}

/** Coefficient of variation of a set of durations, used as a temporal-consistency proxy. */
export function temporalConsistency(durationsMs: number[]): number | null {
  if (durationsMs.length < 2) return null;
  const mean = durationsMs.reduce((a, b) => a + b, 0) / durationsMs.length;
  if (mean === 0) return null;
  const variance = durationsMs.reduce((a, b) => a + (b - mean) ** 2, 0) / durationsMs.length;
  const stdDev = Math.sqrt(variance);
  return stdDev / mean;
}
