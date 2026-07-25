import type { AssessmentResultBase, AssessmentType } from '@/types/assessment';
import type { Finding } from '@/types/findings';
import { FINDING_RULES } from './rules';
import { computeConfidence, validityFromCaptureQuality } from './confidenceValidity';

/**
 * Deterministically derives the "observable finding" layer from one
 * assessment's raw measurements (metrics) and capture quality. Never uses
 * an AI model - purely rule evaluation against FINDING_RULES.
 */
export function deriveFindingsForResult(result: AssessmentResultBase): Finding[] {
  const rules = FINDING_RULES.filter((r) => r.sourceAssessment === result.assessmentType);
  const validity = validityFromCaptureQuality(result.captureQuality);
  const trackingCompletenessFraction =
    typeof result.metrics.trackingCompletenessFraction?.value === 'number'
      ? result.metrics.trackingCompletenessFraction.value
      : null;

  const findings: Finding[] = [];
  for (const rule of rules) {
    const evaluation = rule.evaluate(result.metrics);
    if (!evaluation) continue;

    const supportingMetrics = rule.supportingMeasurementIds.map((id) => result.metrics[id]).filter((m) => m !== undefined);

    findings.push({
      id: `${result.assessmentType}-${rule.id}`,
      ruleId: rule.id,
      sourceAssessment: result.assessmentType,
      themeId: rule.themeId,
      label: rule.label,
      explanation: evaluation.explanation,
      supportingMeasurementIds: rule.supportingMeasurementIds,
      confidence: computeConfidence(supportingMetrics, trackingCompletenessFraction),
      severity: evaluation.severity,
      validity,
    });
  }
  return findings;
}

/** Derives findings across every completed assessment result in a session. */
export function deriveAllFindings(results: Partial<Record<AssessmentType, AssessmentResultBase>>): Finding[] {
  const all: Finding[] = [];
  for (const result of Object.values(results)) {
    if (!result) continue;
    all.push(...deriveFindingsForResult(result));
  }
  return all;
}
