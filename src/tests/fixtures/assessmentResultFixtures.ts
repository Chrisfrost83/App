import type { AssessmentResultBase, AssessmentType } from '@/types/assessment';
import type { CaptureQuality, Metric } from '@/types/metrics';
import { goodMetric } from '@/types/metrics';

/**
 * Builds a synthetic AssessmentResultBase for rules-engine testing only.
 * Never used as a real application result.
 */
export function buildResult(
  assessmentType: AssessmentType,
  metricValues: Record<string, number | string>,
  overrides: Partial<Pick<AssessmentResultBase, 'captureQuality' | 'status'>> = {}
): AssessmentResultBase {
  const metrics: Record<string, Metric<number | string>> = {
    trackingCompletenessFraction: goodMetric(0.95, 'fraction'),
  };
  for (const [id, value] of Object.entries(metricValues)) {
    metrics[id] = goodMetric(value, typeof value === 'number' ? 'unit' : 'category');
  }

  return {
    assessmentType,
    startedAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
    status: overrides.status ?? 'complete',
    captureQuality: overrides.captureQuality ?? 'good',
    qualityNotes: [],
    observations: [],
    events: [],
    metrics,
    frames: [],
    manuallyCorrected: false,
  };
}

export function withCaptureQuality(result: AssessmentResultBase, captureQuality: CaptureQuality): AssessmentResultBase {
  return { ...result, captureQuality };
}
