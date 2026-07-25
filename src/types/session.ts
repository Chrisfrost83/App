import type { AssessmentResultBase, AssessmentType } from './assessment';
import type { ExerciseRecommendation } from './exercise';
import type { MovementTheme, RecommendationOutcome } from './recommendation';
import type { Finding } from './findings';
import type { EngineAgreementRecord, PractitionerDecision } from './practitionerReview';

export interface SafetyConfirmations {
  areaClear: boolean;
  chairStable: boolean;
  cameraSecure: boolean;
  understandsPrototype: boolean;
  confirmedAt: string | null;
}

/**
 * Pre-assessment safety questionnaire, completed before any assessment
 * starts (spec: "Add a pre-assessment safety questionnaire"). Answers feed
 * both an immediate escalation pathway and the recommendation-blocking
 * rules later.
 */
export interface SafetyQuestionnaireAnswers {
  hasUnsafePain: boolean | null;
  advisedAgainstUnsupervisedExercise: boolean | null;
  hasRecentDizzinessOrFalls: boolean | null;
  needsSupervisionForSafety: boolean | null;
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
  safetyQuestionnaire: SafetyQuestionnaireAnswers | null;
  results: Partial<Record<AssessmentType, AssessmentResultBase>>;
  findings: Finding[];
  themes: MovementTheme[];
  recommendations: ExerciseRecommendation[];
  recommendationOutcome: RecommendationOutcome | null;
  practitionerDecisions: PractitionerDecision[];
  agreementRecords: EngineAgreementRecord[];
  reviewerApproved: boolean;
}
