import type { MovementThemeId } from './exercise';

export interface MovementTheme {
  id: MovementThemeId;
  title: string;
  evidence: string[];
  /** Higher = stronger evidence weight, used only to rank/prioritise themes (not a clinical score). */
  weight: number;
}
