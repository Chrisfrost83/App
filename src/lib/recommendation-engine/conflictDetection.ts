import type { AssessmentResultBase, AssessmentType } from '@/types/assessment';
import type { Finding } from '@/types/findings';
import type { FindingConflict } from '@/types/recommendation';
import { SEVERITY_BANDS } from '@/constants/findingThresholds';

function numericValue(metric: { value: number | string | null } | undefined): number | null {
  if (!metric || typeof metric.value !== 'number') return null;
  return metric.value;
}

function hasReliableCapture(result: AssessmentResultBase | undefined): result is AssessmentResultBase {
  return !!result && result.captureQuality !== 'insufficient_data' && result.captureQuality !== 'repeat_recommended';
}

const CONCERNING_SEVERITIES = new Set(['moderate', 'marked']);

/**
 * Detects material disagreement between findings from different assessments
 * about the same underlying movement capacity. Currently checks rising
 * capacity, the one capacity independently measured by both Sit-to-Stand
 * (average rising time) and Timed Up and Go (chair-rise time) - a
 * deliberately narrow, explicit set of rules rather than a generic
 * "everything might conflict" heuristic, so every conflict is auditable.
 */
export function detectConflicts(
  findings: Finding[],
  results: Partial<Record<AssessmentType, AssessmentResultBase>>
): FindingConflict[] {
  const conflicts: FindingConflict[] = [];

  const stsResult = results['sit-to-stand'];
  const tugResult = results['timed-up-and-go'];
  if (hasReliableCapture(stsResult) && hasReliableCapture(tugResult)) {
    const stsRising = numericValue(stsResult.metrics.averageRisingTimeSeconds);
    const tugChairRise = numericValue(tugResult.metrics.chairRiseTimeSeconds);

    if (stsRising !== null && tugChairRise !== null) {
      const stsFinding = findings.find((f) => f.id === 'sit-to-stand-STS-RISE');
      const tugFinding = findings.find((f) => f.id === 'timed-up-and-go-TUG-CHAIRRISE');
      const stsConcerning = !!stsFinding && CONCERNING_SEVERITIES.has(stsFinding.severity);
      const tugConcerning = !!tugFinding && CONCERNING_SEVERITIES.has(tugFinding.severity);
      const stsClearlyFast = stsRising < SEVERITY_BANDS.stsRisingTimeSeconds.mild * 0.7;
      const tugClearlyFast = tugChairRise < SEVERITY_BANDS.tugChairRiseSeconds.mild * 0.7;

      if ((stsConcerning && tugClearlyFast) || (tugConcerning && stsClearlyFast)) {
        conflicts.push({
          id: 'CONFLICT-RISING',
          themeId: 'sit-to-stand-control',
          findingIds: [stsFinding, tugFinding].filter((f): f is Finding => !!f).map((f) => f.id),
          description: `Sit-to-Stand rising time (${stsRising.toFixed(1)}s) and Timed Up and Go chair-rise time (${tugChairRise.toFixed(1)}s) point in different directions for the same rising capacity.`,
        });
      }
    }
  }

  return conflicts;
}
