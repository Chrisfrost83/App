export type MovementThemeId =
  | 'sit-to-stand-control'
  | 'gait-and-walking-consistency'
  | 'turning-confidence-and-control'
  | 'static-balance-control';

export type ExerciseCategory = 'rising-strength' | 'static-balance' | 'gait-mobility';

export type ClinicalReviewStatus = 'not_yet_reviewed' | 'reviewed_pending_signoff' | 'clinically_reviewed';

export interface CuratedExercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  /** Themes this exercise is a validated candidate for. A theme with no exercise mapped here is an intentional gap (spec: "no validated mapping"). */
  themes: MovementThemeId[];
  purpose: string;
  startingPosition: string;
  instructions: string[];
  /** Default starting dose, e.g. "5-8 repetitions, 1-2 sets". Practitioners may modify this per participant. */
  defaultStartingDose: string;
  supportRequirements: string[];
  regression: string;
  progression: string;
  contraindications: string[];
  stopConditions: string[];
  demonstrationMediaPlaceholder: string;
  clinicalReviewStatus: ClinicalReviewStatus;
  /** Semantic version of this exercise's content, bumped whenever wording/dose/instructions change. */
  contentVersion: string;
}

export interface ExerciseRecommendation {
  id: string;
  exercise: CuratedExercise;
  themeId: MovementThemeId;
  role: 'primary' | 'complementary';
  /** Exact finding ids that produced this recommendation, for full traceability. */
  findingIds: string[];
  /** The matching rule id that selected this exercise for this theme. */
  ruleId: string;
  supportingFindingLabels: string[];
  reason: string;
}
