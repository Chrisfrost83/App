/** Fixed, non-clinical reassessment policy: a general suggestion to revisit the assessments, not a personalised medical schedule. */
export const REASSESSMENT_MIN_WEEKS = 2;
export const REASSESSMENT_MAX_WEEKS = 4;

export function reassessmentGuidance(): string {
  return `Consider repeating these assessments in ${REASSESSMENT_MIN_WEEKS}-${REASSESSMENT_MAX_WEEKS} weeks, or sooner if anything changes, to see whether observations have changed.`;
}
