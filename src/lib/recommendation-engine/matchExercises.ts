import type { MovementTheme } from '@/types/recommendation';
import type { CuratedExercise, ExerciseRecommendation } from '@/types/exercise';
import { EXERCISE_LIBRARY } from '@/exercises/library';

export interface SafetyExclusionFlags {
  hasUnsafePain: boolean;
  needsSupervisionForSafety: boolean;
}

export interface ThemeMatchResult {
  recommendations: ExerciseRecommendation[];
  /** Themes with observable findings but no exercise in the library maps to them. */
  unmatchedThemeIds: MovementTheme['id'][];
}

/**
 * Deterministic theme -> exercise matching: at most one exercise per theme,
 * at most two total, never the same exercise twice, from ranked themes
 * (highest evidence weight first). Every recommendation records the exact
 * rule id and finding ids that produced it (spec: "every recommendation
 * must show exactly which finding and rule produced it").
 */
export function matchExercises(themes: MovementTheme[], safety: SafetyExclusionFlags): ThemeMatchResult {
  const recommendations: ExerciseRecommendation[] = [];
  const unmatchedThemeIds: MovementTheme['id'][] = [];
  const usedExerciseIds = new Set<string>();

  for (const theme of themes) {
    if (recommendations.length >= 2) break;

    const candidates = EXERCISE_LIBRARY.filter(
      (exercise) => exercise.themes.includes(theme.id) && !isExcluded(exercise, safety) && !usedExerciseIds.has(exercise.id)
    );

    if (candidates.length === 0) {
      unmatchedThemeIds.push(theme.id);
      continue;
    }

    const chosen = candidates[0];
    const ruleId = `MATCH-${theme.id}`;
    usedExerciseIds.add(chosen.id);
    recommendations.push({
      id: `rec-${theme.id}`,
      exercise: chosen,
      themeId: theme.id,
      role: recommendations.length === 0 ? 'primary' : 'complementary',
      findingIds: theme.findingIds,
      ruleId,
      supportingFindingLabels: theme.evidence,
      reason: buildReason(chosen, theme),
    });
  }

  return { recommendations, unmatchedThemeIds };
}

function isExcluded(exercise: CuratedExercise, safety: SafetyExclusionFlags): boolean {
  if (safety.hasUnsafePain) return true;
  if (safety.needsSupervisionForSafety && exercise.category === 'static-balance') return true;
  return false;
}

function buildReason(exercise: CuratedExercise, theme: MovementTheme): string {
  return `Based on the observable movement findings recorded in this session (${theme.evidence.join('; ')}), "${exercise.name}" is a suggested exercise to practise. Practitioner review is required before this is treated as a plan.`;
}
