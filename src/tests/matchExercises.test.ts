import { describe, expect, it } from 'vitest';
import { matchExercises, type SafetyExclusionFlags } from '@/lib/recommendation-engine/matchExercises';
import { deriveMovementThemes } from '@/lib/recommendation-engine/themes';
import { buildFinding } from '@/tests/fixtures/findingFixtures';

const NO_EXCLUSIONS: SafetyExclusionFlags = { hasUnsafePain: false, needsSupervisionForSafety: false };

describe('matchExercises', () => {
  it('selects a primary exercise for the highest-weighted theme', () => {
    const themes = deriveMovementThemes([
      buildFinding({ themeId: 'sit-to-stand-control', severity: 'marked', confidence: 'high' }),
    ]);
    const { recommendations } = matchExercises(themes, NO_EXCLUSIONS);
    expect(recommendations.length).toBe(1);
    expect(recommendations[0].role).toBe('primary');
    expect(recommendations[0].exercise.themes).toContain('sit-to-stand-control');
  });

  it('records the exact rule id and finding ids that produced the recommendation', () => {
    const findings = [buildFinding({ themeId: 'sit-to-stand-control', ruleId: 'STS-RISE' })];
    const themes = deriveMovementThemes(findings);
    const { recommendations } = matchExercises(themes, NO_EXCLUSIONS);
    expect(recommendations[0].ruleId).toBe('MATCH-sit-to-stand-control');
    expect(recommendations[0].findingIds).toEqual(themes[0].findingIds);
  });

  it('never recommends more than two exercises even with three ranked themes', () => {
    const themes = deriveMovementThemes([
      buildFinding({ themeId: 'sit-to-stand-control', severity: 'marked', confidence: 'high' }),
      buildFinding({ themeId: 'static-balance-control', severity: 'moderate', confidence: 'high' }),
      buildFinding({ themeId: 'gait-and-walking-consistency', severity: 'mild', confidence: 'high' }),
    ]);
    const { recommendations } = matchExercises(themes, NO_EXCLUSIONS);
    expect(recommendations.length).toBeLessThanOrEqual(2);
  });

  it('selects one exercise per category when both strength and balance findings are present', () => {
    const themes = deriveMovementThemes([
      buildFinding({ themeId: 'sit-to-stand-control', severity: 'marked', confidence: 'high' }),
      buildFinding({ themeId: 'static-balance-control', severity: 'moderate', confidence: 'high' }),
    ]);
    const { recommendations } = matchExercises(themes, NO_EXCLUSIONS);
    expect(recommendations.length).toBe(2);
    expect(recommendations[0].role).toBe('primary');
    expect(recommendations[1].role).toBe('complementary');
    const categories = recommendations.map((r) => r.exercise.category);
    expect(new Set(categories).size).toBe(2);
  });

  it('never recommends the same exercise twice', () => {
    const themes = deriveMovementThemes([
      buildFinding({ themeId: 'sit-to-stand-control', severity: 'marked', confidence: 'high' }),
      buildFinding({ themeId: 'gait-and-walking-consistency', severity: 'mild', confidence: 'high' }),
    ]);
    const { recommendations } = matchExercises(themes, NO_EXCLUSIONS);
    const ids = recommendations.map((r) => r.exercise.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('excludes every exercise when hasUnsafePain is true', () => {
    const themes = deriveMovementThemes([buildFinding({ themeId: 'sit-to-stand-control' })]);
    const { recommendations, unmatchedThemeIds } = matchExercises(themes, {
      hasUnsafePain: true,
      needsSupervisionForSafety: false,
    });
    expect(recommendations).toEqual([]);
    expect(unmatchedThemeIds).toEqual(['sit-to-stand-control']);
  });

  it('excludes static-balance exercises when needsSupervisionForSafety is true but still matches other categories', () => {
    const themes = deriveMovementThemes([
      buildFinding({ themeId: 'static-balance-control', severity: 'marked', confidence: 'high' }),
      buildFinding({ themeId: 'sit-to-stand-control', severity: 'mild', confidence: 'high' }),
    ]);
    const { recommendations, unmatchedThemeIds } = matchExercises(themes, {
      hasUnsafePain: false,
      needsSupervisionForSafety: true,
    });
    expect(recommendations.some((r) => r.exercise.category === 'static-balance')).toBe(false);
    expect(unmatchedThemeIds).toContain('static-balance-control');
    expect(recommendations.some((r) => r.exercise.category === 'rising-strength')).toBe(true);
  });

  it('reports the turning-confidence-and-control theme as unmatched since no exercise maps to it', () => {
    const themes = deriveMovementThemes([buildFinding({ themeId: 'turning-confidence-and-control' })]);
    const { recommendations, unmatchedThemeIds } = matchExercises(themes, NO_EXCLUSIONS);
    expect(recommendations).toEqual([]);
    expect(unmatchedThemeIds).toEqual(['turning-confidence-and-control']);
  });

  it('returns no recommendations and no unmatched themes for an empty theme list', () => {
    const { recommendations, unmatchedThemeIds } = matchExercises([], NO_EXCLUSIONS);
    expect(recommendations).toEqual([]);
    expect(unmatchedThemeIds).toEqual([]);
  });
});
