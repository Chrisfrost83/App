export type PractitionerAction = 'approved' | 'replaced' | 'dosage-modified' | 'rejected';

export const PRACTITIONER_ACTION_LABEL: Record<PractitionerAction, string> = {
  approved: 'Approved',
  replaced: 'Replaced with a different exercise',
  'dosage-modified': 'Dosage modified',
  rejected: 'Rejected',
};

export interface PractitionerDecision {
  recommendationId: string;
  action: PractitionerAction;
  replacementExerciseId?: string;
  modifiedDosage?: string;
  reason: string;
  decidedAt: string;
}

/**
 * Records whether the practitioner agreed with the engine's suggestion, for
 * later validation of the rules engine against practitioner judgement
 * (spec: "record agreement between the engine and practitioner").
 */
export interface EngineAgreementRecord {
  recommendationId: string;
  engineExerciseId: string;
  practitionerAction: PractitionerAction;
  agreed: boolean;
  recordedAt: string;
}
