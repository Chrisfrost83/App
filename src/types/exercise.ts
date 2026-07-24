export type MovementThemeId =
  | 'sit-to-stand-control'
  | 'gait-and-walking-consistency'
  | 'turning-confidence-and-control'
  | 'static-balance-control';

export type ExerciseLevel = 'gentle' | 'standard' | 'progressed';

export interface CuratedExercise {
  id: string;
  name: string;
  purpose: string;
  themes: MovementThemeId[];
  level: ExerciseLevel;
  equipment: string[];
  startingPosition: string;
  instructions: string[];
  durationOrReps: string;
  progression: string;
  regression: string;
  safetyNotes: string[];
  contraindicationFlags: string[];
  mediaPlaceholder: string;
  /** Returns true if this exercise is a suitable candidate given the observed theme ids. */
  suitableFor: (observedThemeIds: MovementThemeId[]) => boolean;
  /** Returns true if this exercise must be excluded given safety-screening answers. */
  excludedBy: (safety: { hasUnsafePain: boolean; neededPhysicalAssistance: boolean }) => boolean;
  reasonTemplate: (evidence: string[]) => string;
}

export interface ExerciseRecommendation {
  exercise: CuratedExercise;
  theme: MovementThemeId;
  role: 'primary' | 'complementary';
  supportingObservations: string[];
  reason: string;
}
