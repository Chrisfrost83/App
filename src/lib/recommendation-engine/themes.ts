import type { Finding, ConfidenceLevel, SeverityLevel } from '@/types/findings';
import type { MovementTheme } from '@/types/recommendation';
import type { MovementThemeId } from '@/types/exercise';

export const THEME_TITLES: Record<MovementThemeId, string> = {
  'sit-to-stand-control': 'Rising strength and control',
  'gait-and-walking-consistency': 'Walking and movement consistency',
  'turning-confidence-and-control': 'Turning confidence and control',
  'static-balance-control': 'Static balance control',
};

const SEVERITY_WEIGHT: Record<SeverityLevel, number> = { none: 0, mild: 1, moderate: 2, marked: 3 };
const CONFIDENCE_WEIGHT: Record<ConfidenceLevel, number> = { low: 0.5, moderate: 0.8, high: 1 };
const CONFIDENCE_RANK: Record<ConfidenceLevel, number> = { low: 0, moderate: 1, high: 2 };
const SEVERITY_RANK: Record<SeverityLevel, number> = { none: 0, mild: 1, moderate: 2, marked: 3 };

/**
 * Groups the finding layer into up to three ranked movement themes.
 * Findings whose source assessment had invalid capture quality are excluded
 * from ranking entirely (spec: recommendations must not rest on invalid
 * assessments) but remain visible in the raw findings list for audit.
 */
export function deriveMovementThemes(findings: Finding[]): MovementTheme[] {
  const usable = findings.filter((f) => f.validity !== 'invalid');
  const byTheme = new Map<MovementThemeId, Finding[]>();

  for (const finding of usable) {
    const list = byTheme.get(finding.themeId) ?? [];
    list.push(finding);
    byTheme.set(finding.themeId, list);
  }

  const themes: MovementTheme[] = Array.from(byTheme.entries()).map(([id, themeFindings]) => {
    const weight = themeFindings.reduce((sum, f) => sum + SEVERITY_WEIGHT[f.severity] * CONFIDENCE_WEIGHT[f.confidence], 0);
    const confidence = themeFindings.reduce<ConfidenceLevel>(
      (worst, f) => (CONFIDENCE_RANK[f.confidence] < CONFIDENCE_RANK[worst] ? f.confidence : worst),
      'high'
    );
    const severity = themeFindings.reduce<SeverityLevel>(
      (max, f) => (SEVERITY_RANK[f.severity] > SEVERITY_RANK[max] ? f.severity : max),
      'none'
    );
    return {
      id,
      title: THEME_TITLES[id],
      findingIds: themeFindings.map((f) => f.id),
      evidence: themeFindings.map((f) => f.explanation),
      confidence,
      severity,
      weight,
    };
  });

  return themes.sort((a, b) => b.weight - a.weight).slice(0, 3);
}
