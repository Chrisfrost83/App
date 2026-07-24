/**
 * Every derived movement measurement in the app is expressed as a Metric so
 * that the UI can never present a number without also stating how trustworthy
 * it is. See AGENTS spec section 12.
 */

export type MetricQuality = 'good' | 'limited' | 'unavailable';

export interface Metric<T = number> {
  value: T | null;
  unit: string;
  quality: MetricQuality;
  reason?: string;
}

export function goodMetric<T>(value: T, unit: string): Metric<T> {
  return { value, unit, quality: 'good' };
}

export function limitedMetric<T>(value: T, unit: string, reason: string): Metric<T> {
  return { value, unit, quality: 'limited', reason };
}

export function unavailableMetric<T>(unit: string, reason: string): Metric<T> {
  return { value: null, unit, quality: 'unavailable', reason };
}

export type CaptureQuality = 'good' | 'usable_with_limitations' | 'repeat_recommended' | 'insufficient_data';

export const CAPTURE_QUALITY_LABEL: Record<CaptureQuality, string> = {
  good: 'Good capture quality',
  usable_with_limitations: 'Usable with limitations',
  repeat_recommended: 'Repeat recommended',
  insufficient_data: 'Insufficient data',
};

export interface QualityFactors {
  frameRate: number;
  landmarkVisibilityAvg: number;
  missingFramePercentage: number;
  cameraMovementDetected: boolean;
  personLeftFrame: boolean;
  jitterScore: number;
  requiredLandmarksVisible: boolean;
  keyEventConfidenceAvg: number;
  assessmentCompleted: boolean;
  manualCorrectionsMade: boolean;
}
