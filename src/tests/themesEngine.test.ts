import { describe, expect, it } from 'vitest';
import { deriveMovementThemes } from '@/lib/recommendation-engine/themes';
import { buildFinding } from '@/tests/fixtures/findingFixtures';

describe('deriveMovementThemes', () => {
  it('groups findings into themes and ranks by weight', () => {
    const themes = deriveMovementThemes([
      buildFinding({ themeId: 'sit-to-stand-control', severity: 'marked', confidence: 'high' }),
      buildFinding({ themeId: 'sit-to-stand-control', severity: 'moderate', confidence: 'high' }),
      buildFinding({ themeId: 'static-balance-control', severity: 'mild', confidence: 'low' }),
    ]);
    expect(themes[0].id).toBe('sit-to-stand-control');
    expect(themes[0].findingIds.length).toBe(2);
  });

  it('returns at most three themes', () => {
    const themes = deriveMovementThemes([
      buildFinding({ themeId: 'sit-to-stand-control' }),
      buildFinding({ themeId: 'gait-and-walking-consistency' }),
      buildFinding({ themeId: 'turning-confidence-and-control' }),
      buildFinding({ themeId: 'static-balance-control' }),
    ]);
    expect(themes.length).toBeLessThanOrEqual(3);
  });

  it('excludes findings from invalid assessments entirely', () => {
    const themes = deriveMovementThemes([buildFinding({ themeId: 'sit-to-stand-control', validity: 'invalid' })]);
    expect(themes.length).toBe(0);
  });

  it('rolls up theme confidence to the weakest contributing finding', () => {
    const themes = deriveMovementThemes([
      buildFinding({ themeId: 'sit-to-stand-control', confidence: 'high' }),
      buildFinding({ themeId: 'sit-to-stand-control', confidence: 'low' }),
    ]);
    expect(themes[0].confidence).toBe('low');
  });

  it('rolls up theme severity to the most severe contributing finding', () => {
    const themes = deriveMovementThemes([
      buildFinding({ themeId: 'sit-to-stand-control', severity: 'mild' }),
      buildFinding({ themeId: 'sit-to-stand-control', severity: 'marked' }),
    ]);
    expect(themes[0].severity).toBe('marked');
  });

  it('returns an empty list when there are no findings', () => {
    expect(deriveMovementThemes([])).toEqual([]);
  });
});
