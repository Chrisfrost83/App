import type { AssessmentResultBase, AssessmentType } from '@/types/assessment';
import type { MovementTheme } from '@/types/recommendation';
import type { MovementThemeId } from '@/types/exercise';
import { OBSERVATION_THEME_MAP, THEME_TITLES } from './observationThemeMap';

/**
 * Groups observations from completed, quality-acceptable assessments into up
 * to three ranked movement themes. Ignores metrics/observations from
 * assessments with insufficient capture quality (spec section 15, step 2).
 */
export function deriveMovementThemes(results: Partial<Record<AssessmentType, AssessmentResultBase>>): MovementTheme[] {
  const themeMap = new Map<MovementThemeId, { evidence: string[]; weight: number }>();

  for (const [type, result] of Object.entries(results) as [AssessmentType, AssessmentResultBase | undefined][]) {
    if (!result) continue;
    if (result.captureQuality === 'insufficient_data') continue;
    const qualityWeight = result.captureQuality === 'good' ? 1 : 0.7;

    for (const observation of result.observations) {
      const key = `${type}:${observation.id}`;
      const themeId = OBSERVATION_THEME_MAP[key];
      if (!themeId) continue;

      const entry = themeMap.get(themeId) ?? { evidence: [], weight: 0 };
      entry.evidence.push(observation.text);
      entry.weight += qualityWeight;
      themeMap.set(themeId, entry);
    }
  }

  const themes: MovementTheme[] = Array.from(themeMap.entries()).map(([id, { evidence, weight }]) => ({
    id,
    title: THEME_TITLES[id],
    evidence,
    weight,
  }));

  return themes.sort((a, b) => b.weight - a.weight).slice(0, 3);
}
