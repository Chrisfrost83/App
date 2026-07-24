import type { AssessmentResultBase, AssessmentType } from './assessment';
import type { ExerciseRecommendation } from './exercise';
import type { MovementTheme } from './recommendation';

export interface SafetyConfirmations {
  areaClear: boolean;
  chairStable: boolean;
  cameraSecure: boolean;
  understandsPrototype: boolean;
  confirmedAt: string | null;
}

export interface SafetyScreeningAnswers {
  hasUnsafePain: boolean | null;
  advisedAgainstUnsupervisedExercise: boolean | null;
  experiencedConcerningSymptoms: boolean | null;
  neededPhysicalAssistance: boolean | null;
  prefersProfessionalReview: boolean | null;
  answeredAt: string | null;
}

export interface SessionInfo {
  sessionId: string;
  createdAt: string;
  appVersion: string;
  modelConfigurationVersion: string;
  userAgent: string;
}

export interface MovementSession {
  session: SessionInfo;
  safety: SafetyConfirmations;
  safetyScreening: SafetyScreeningAnswers | null;
  results: Partial<Record<AssessmentType, AssessmentResultBase>>;
  themes: MovementTheme[];
  recommendations: ExerciseRecommendation[];
  reviewerApproved: boolean;
}
