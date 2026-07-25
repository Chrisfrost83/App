import type { AssessmentResultBase, AssessmentType } from '@/types/assessment';
import type { Finding } from '@/types/findings';
import type { MovementTheme, RecommendationOutcome } from '@/types/recommendation';
import type { SafetyQuestionnaireAnswers } from '@/types/session';
import { deriveAllFindings } from '@/lib/findings-engine/deriveFindings';
import { deriveMovementThemes } from './themes';
import { detectConflicts } from './conflictDetection';
import { evaluateBlocking } from './blockingRules';
import { matchExercises } from './matchExercises';

export interface RecommendationComputation {
  findings: Finding[];
  themes: MovementTheme[];
  outcome: RecommendationOutcome;
}

/**
 * The single orchestration entry point tying together every data layer:
 * raw measurements (already on AssessmentResultBase.metrics) -> findings ->
 * themes -> blocking rules -> matched recommendations. Nothing here calls
 * a generative model; every step is a deterministic, unit-tested function.
 */
export function computeRecommendationOutcome(
  results: Partial<Record<AssessmentType, AssessmentResultBase>>,
  safetyAnswers: SafetyQuestionnaireAnswers | null
): RecommendationComputation {
  const findings = deriveAllFindings(results);
  const themes = deriveMovementThemes(findings);
  const conflicts = detectConflicts(findings, results);
  const blocking = evaluateBlocking({ results, themes, safetyAnswers, conflicts });

  if (blocking.blocked) {
    return {
      findings,
      themes,
      outcome: {
        recommendations: [],
        blocked: true,
        blockReasons: blocking.reasons,
        unmatchedThemeIds: [],
        conflicts,
        practitionerReviewRequired: true,
      },
    };
  }

  const { recommendations, unmatchedThemeIds } = matchExercises(themes, {
    hasUnsafePain: safetyAnswers?.hasUnsafePain ?? false,
    needsSupervisionForSafety: safetyAnswers?.needsSupervisionForSafety ?? false,
  });

  const blockReasons = [...blocking.reasons];
  if (recommendations.length === 0 && themes.length > 0 && unmatchedThemeIds.length === themes.length) {
    blockReasons.push('no-mapping');
  }

  return {
    findings,
    themes,
    outcome: {
      recommendations,
      blocked: false,
      blockReasons,
      unmatchedThemeIds,
      conflicts,
      practitionerReviewRequired: recommendations.length === 0 || unmatchedThemeIds.length > 0,
    },
  };
}
