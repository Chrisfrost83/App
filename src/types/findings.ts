import type { AssessmentType } from './assessment';
import type { MovementThemeId } from './exercise';

/**
 * The "observable finding" data layer: sits between raw measurements
 * (Metric<T> on AssessmentResultBase) and inferred movement themes.
 * Derived deterministically from metrics + capture quality - never from an
 * AI model. See src/lib/findings-engine/deriveFindings.ts.
 */

export type ConfidenceLevel = 'high' | 'moderate' | 'low';
export type SeverityLevel = 'none' | 'mild' | 'moderate' | 'marked';
export type ValidityStatus = 'valid' | 'limited' | 'invalid';

export interface Finding {
  id: string;
  /** The finding-derivation rule that produced this finding, for auditability. */
  ruleId: string;
  sourceAssessment: AssessmentType;
  themeId: MovementThemeId;
  label: string;
  explanation: string;
  /** Metric ids on the source AssessmentResultBase.metrics that back this finding. */
  supportingMeasurementIds: string[];
  confidence: ConfidenceLevel;
  severity: SeverityLevel;
  validity: ValidityStatus;
}
