import type { MovementTheme } from '@/types/recommendation';
import type { CuratedExercise, ExerciseRecommendation } from '@/types/exercise';
import { EXERCISE_LIBRARY } from '@/exercises/library';

export interface SafetyScreeningFlags {
  hasUnsafePain: boolean;
  neededPhysicalAssistance: boolean;
}

/**
 * Deterministic rules engine: ranked themes -> one primary exercise and
 * optionally one complementary exercise from a different theme, filtered by
 * safety exclusion flags. Never selects two exercises that overlap heavily
 * on equipment/level for the same theme (spec section 15).
 */
export function matchExercises(themes: MovementTheme[], safety: SafetyScreeningFlags): ExerciseRecommendation[] {
  const recommendations: ExerciseRecommendation[] = [];
  const usedExerciseIds = new Set<string>();

  for (const theme of themes) {
    if (recommendations.length >= 2) break;

    const candidates = EXERCISE_LIBRARY.filter(
      (exercise) => exercise.suitableFor([theme.id]) && !exercise.excludedBy(safety) && !usedExerciseIds.has(exercise.id)
    );
    if (candidates.length === 0) continue;

    const chosen = pickBestCandidate(candidates, recommendations.length === 0 ? 'gentle' : 'standard');
    if (!chosen) continue;

    usedExerciseIds.add(chosen.id);
    recommendations.push({
      exercise: chosen,
      theme: theme.id,
      role: recommendations.length === 0 ? 'primary' : 'complementary',
      supportingObservations: theme.evidence,
      reason: chosen.reasonTemplate(theme.evidence),
    });
  }

  return recommendations;
}

function pickBestCandidate(candidates: CuratedExercise[], preferredLevel: 'gentle' | 'standard'): CuratedExercise | null {
  const preferred = candidates.find((c) => c.level === preferredLevel);
  return preferred ?? candidates[0] ?? null;
}
