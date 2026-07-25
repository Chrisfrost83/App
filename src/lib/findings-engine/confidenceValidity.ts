import type { CaptureQuality, Metric } from '@/types/metrics';
import type { ConfidenceLevel, ValidityStatus } from '@/types/findings';
import { POSE_CONFIDENCE_THRESHOLDS } from '@/constants/findingThresholds';

/**
 * Validity status is a direct, deterministic mapping from the assessment's
 * overall capture-quality rating. A finding can never be reported as valid
 * from an assessment whose capture quality was poor, regardless of what an
 * individual metric looks like.
 */
export function validityFromCaptureQuality(captureQuality: CaptureQuality): ValidityStatus {
  switch (captureQuality) {
    case 'good':
      return 'valid';
    case 'usable_with_limitations':
      return 'limited';
    case 'repeat_recommended':
    case 'insufficient_data':
      return 'invalid';
  }
}

/**
 * Confidence combines (a) the quality of the specific metrics backing this
 * finding and (b) the assessment's overall pose-tracking completeness
 * ("pose confidence"). Both must be strong for a 'high' rating.
 */
export function computeConfidence(
  supportingMetrics: Metric<number | string>[],
  trackingCompletenessFraction: number | null
): ConfidenceLevel {
  const worstMetricQuality = supportingMetrics.reduce<'good' | 'limited' | 'unavailable'>((worst, m) => {
    if (m.quality === 'unavailable' || worst === 'unavailable') return 'unavailable';
    if (m.quality === 'limited' || worst === 'limited') return 'limited';
    return 'good';
  }, 'good');

  if (worstMetricQuality === 'unavailable') return 'low';

  const tracking = trackingCompletenessFraction ?? 1;
  if (worstMetricQuality === 'good' && tracking >= POSE_CONFIDENCE_THRESHOLDS.highMin) return 'high';
  if (tracking < POSE_CONFIDENCE_THRESHOLDS.moderateMin) return 'low';
  return 'moderate';
}
