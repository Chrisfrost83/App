import type { ConfidenceLevel, Finding, SeverityLevel, ValidityStatus } from '@/types/findings';
import type { AssessmentType } from '@/types/assessment';
import type { MovementThemeId } from '@/types/exercise';

let counter = 0;

/** Builds a synthetic Finding for theme/blocking/conflict rule testing only. */
export function buildFinding(overrides: Partial<Finding> = {}): Finding {
  counter += 1;
  const sourceAssessment: AssessmentType = overrides.sourceAssessment ?? 'sit-to-stand';
  const ruleId = overrides.ruleId ?? `TEST-${counter}`;
  return {
    id: overrides.id ?? `${sourceAssessment}-${ruleId}`,
    ruleId,
    sourceAssessment,
    themeId: overrides.themeId ?? ('sit-to-stand-control' as MovementThemeId),
    label: overrides.label ?? 'Test finding',
    explanation: overrides.explanation ?? 'A test finding explanation.',
    supportingMeasurementIds: overrides.supportingMeasurementIds ?? ['someMetric'],
    confidence: overrides.confidence ?? ('high' as ConfidenceLevel),
    severity: overrides.severity ?? ('moderate' as SeverityLevel),
    validity: overrides.validity ?? ('valid' as ValidityStatus),
  };
}
