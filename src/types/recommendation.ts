import type { ExerciseRecommendation, MovementThemeId } from './exercise';
import type { ConfidenceLevel, SeverityLevel } from './findings';

export type ExerciseRecommendationList = ExerciseRecommendation[];

export interface MovementTheme {
  id: MovementThemeId;
  title: string;
  /** Ids of the Finding objects that make up this theme, for traceability back to the finding layer. */
  findingIds: string[];
  evidence: string[];
  confidence: ConfidenceLevel;
  severity: SeverityLevel;
  /** Higher = stronger evidence weight, used only to rank/prioritise themes (not a clinical score). */
  weight: number;
}

export type RecommendationBlockReason =
  | 'poor-validity'
  | 'low-confidence'
  | 'safety-exclusion'
  | 'assistance-required'
  | 'conflicting-findings'
  | 'no-mapping';

export const BLOCK_REASON_LABEL: Record<RecommendationBlockReason, string> = {
  'poor-validity': 'One or more assessments did not have sufficient capture validity for a recommendation.',
  'low-confidence': 'Pose-tracking confidence was below the threshold required for a recommendation.',
  'safety-exclusion': 'The safety questionnaire identified a reason to avoid an automatic exercise suggestion.',
  'assistance-required': 'Physical assistance was needed during at least one assessment.',
  'conflicting-findings': 'Findings from different assessments conflicted materially and require practitioner review.',
  'no-mapping': 'No validated exercise mapping exists for the observed theme.',
};

export interface FindingConflict {
  id: string;
  themeId: MovementThemeId;
  findingIds: string[];
  description: string;
}

export interface RecommendationOutcome {
  recommendations: ExerciseRecommendationList;
  /** True if automatic recommendations were withheld for any reason - always requires practitioner review in that case. */
  blocked: boolean;
  blockReasons: RecommendationBlockReason[];
  /** Themes with observable findings but no validated exercise mapping in the current library. */
  unmatchedThemeIds: MovementThemeId[];
  conflicts: FindingConflict[];
  /** True whenever recommendations were withheld or conflicts/unmatched themes exist - drives the "practitioner review required" banner. */
  practitionerReviewRequired: boolean;
}
