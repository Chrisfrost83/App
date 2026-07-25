import type { AssessmentResultBase, AssessmentType } from '@/types/assessment';
import type { MovementTheme, RecommendationBlockReason, FindingConflict } from '@/types/recommendation';
import type { SafetyQuestionnaireAnswers } from '@/types/session';

export interface BlockingContext {
  results: Partial<Record<AssessmentType, AssessmentResultBase>>;
  themes: MovementTheme[];
  safetyAnswers: SafetyQuestionnaireAnswers | null;
  conflicts: FindingConflict[];
}

export interface BlockingDecision {
  blocked: boolean;
  reasons: RecommendationBlockReason[];
}

/**
 * Deterministic hard-stop rules: any one of these being true withholds
 * automatic exercise recommendations entirely for this session and routes
 * to practitioner review instead (spec section on "do not recommend
 * exercises when..."). Evaluated independently of theme/exercise matching.
 */
export function evaluateBlocking(ctx: BlockingContext): BlockingDecision {
  const reasons: RecommendationBlockReason[] = [];
  const attemptedResults = Object.values(ctx.results).filter((r): r is AssessmentResultBase => !!r);

  const poorValidity = attemptedResults.some(
    (r) => r.captureQuality === 'repeat_recommended' || r.captureQuality === 'insufficient_data'
  );
  if (poorValidity) reasons.push('poor-validity');

  const lowConfidence = ctx.themes.some((t) => t.confidence === 'low');
  if (lowConfidence) reasons.push('low-confidence');

  const safety = ctx.safetyAnswers;
  if (safety?.hasUnsafePain || safety?.advisedAgainstUnsupervisedExercise || safety?.hasRecentDizzinessOrFalls) {
    reasons.push('safety-exclusion');
  }

  const assistanceRequired = attemptedResults.some((r) => r.status === 'stopped');
  if (assistanceRequired) reasons.push('assistance-required');

  if (ctx.conflicts.length > 0) reasons.push('conflicting-findings');

  return { blocked: reasons.length > 0, reasons };
}
