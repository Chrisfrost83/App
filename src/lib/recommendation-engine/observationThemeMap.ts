import type { AssessmentType } from '@/types/assessment';
import type { MovementThemeId } from '@/types/exercise';

export const THEME_TITLES: Record<MovementThemeId, string> = {
  'sit-to-stand-control': 'Rising strength and control',
  'gait-and-walking-consistency': 'Walking and movement consistency',
  'turning-confidence-and-control': 'Turning confidence and control',
  'static-balance-control': 'Static balance control',
};

/** Maps `${assessmentType}:${observationId}` -> theme, so every theme is traceable to its exact source observation. */
export const OBSERVATION_THEME_MAP: Record<string, MovementThemeId> = {
  'sit-to-stand:slow-rise': 'sit-to-stand-control',
  'sit-to-stand:inconsistent-timing': 'sit-to-stand-control',
  'sit-to-stand:trunk-lean': 'sit-to-stand-control',
  'sit-to-stand:incomplete-stand': 'sit-to-stand-control',
  'sit-to-stand:left-right-diff': 'sit-to-stand-control',

  'timed-up-and-go:prolonged-chair-rise': 'sit-to-stand-control',
  'timed-up-and-go:step-consistency': 'gait-and-walking-consistency',
  'timed-up-and-go:lateral-trunk': 'gait-and-walking-consistency',
  'timed-up-and-go:slower-return': 'gait-and-walking-consistency',
  'timed-up-and-go:extended-turn': 'turning-confidence-and-control',

  'tandem-balance:support-taken': 'static-balance-control',
  'tandem-balance:foot-moved': 'static-balance-control',
  'tandem-balance:increased-hip-movement': 'static-balance-control',
  'tandem-balance:increased-late-movement': 'static-balance-control',
};

export function assessmentPrefix(type: AssessmentType): string {
  return type;
}
