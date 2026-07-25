import type { AssessmentType } from '@/types/assessment';
import type { Metric } from '@/types/metrics';
import type { MovementThemeId } from '@/types/exercise';
import type { SeverityLevel } from '@/types/findings';
import { SEVERITY_BANDS, TANDEM_EARLY_SUPPORT_BANDS, TUG_SLOWER_RETURN_RATIO } from '@/constants/findingThresholds';
import { TANDEM_BALANCE_THRESHOLDS } from '@/constants/thresholds';
import { severityAbove, severityBelow } from './severity';

export type MetricsRecord = Record<string, Metric<number | string>>;

export interface RuleEvaluation {
  severity: SeverityLevel;
  explanation: string;
}

export interface FindingRule {
  id: string;
  sourceAssessment: AssessmentType;
  themeId: MovementThemeId;
  label: string;
  supportingMeasurementIds: string[];
  /** Returns a RuleEvaluation if the rule is triggered, or null if not triggered / not evaluable. */
  evaluate: (metrics: MetricsRecord) => RuleEvaluation | null;
}

function num(metrics: MetricsRecord, id: string): number | null {
  const m = metrics[id];
  if (!m || m.value === null || typeof m.value !== 'number') return null;
  return m.value;
}

function str(metrics: MetricsRecord, id: string): string | null {
  const m = metrics[id];
  if (!m || m.value === null || typeof m.value !== 'string') return null;
  return m.value;
}

export const FINDING_RULES: FindingRule[] = [
  // --- Five-Times Sit-to-Stand ---
  {
    id: 'STS-RISE',
    sourceAssessment: 'sit-to-stand',
    themeId: 'sit-to-stand-control',
    label: 'Slower rising phase',
    supportingMeasurementIds: ['averageRisingTimeSeconds'],
    evaluate: (m) => {
      const v = num(m, 'averageRisingTimeSeconds');
      if (v === null || v < SEVERITY_BANDS.stsRisingTimeSeconds.mild) return null;
      return {
        severity: severityAbove(v, SEVERITY_BANDS.stsRisingTimeSeconds),
        explanation: `Average rising phase took ${v.toFixed(1)}s across repetitions, longer than the ${SEVERITY_BANDS.stsRisingTimeSeconds.mild}s reference point.`,
      };
    },
  },
  {
    id: 'STS-CONSISTENCY',
    sourceAssessment: 'sit-to-stand',
    themeId: 'sit-to-stand-control',
    label: 'Inconsistent repetition timing',
    supportingMeasurementIds: ['repDurationVariation'],
    evaluate: (m) => {
      const v = num(m, 'repDurationVariation');
      if (v === null || v < SEVERITY_BANDS.stsRepDurationVariationCv.mild) return null;
      return {
        severity: severityAbove(v, SEVERITY_BANDS.stsRepDurationVariationCv),
        explanation: `Repetition duration varied more than expected between repetitions (coefficient of variation ${v.toFixed(2)}).`,
      };
    },
  },
  {
    id: 'STS-TRUNK',
    sourceAssessment: 'sit-to-stand',
    themeId: 'sit-to-stand-control',
    label: 'Increased forward trunk lean',
    supportingMeasurementIds: ['maxForwardTrunkLeanDeg'],
    evaluate: (m) => {
      const v = num(m, 'maxForwardTrunkLeanDeg');
      if (v === null || v < SEVERITY_BANDS.stsTrunkLeanDeg.mild) return null;
      return {
        severity: severityAbove(v, SEVERITY_BANDS.stsTrunkLeanDeg),
        explanation: `Forward trunk lean reached ${v.toFixed(0)} degrees during repetitions.`,
      };
    },
  },
  {
    id: 'STS-INCOMPLETE',
    sourceAssessment: 'sit-to-stand',
    themeId: 'sit-to-stand-control',
    label: 'Incomplete upright position',
    supportingMeasurementIds: ['incompleteStandingEvents'],
    evaluate: (m) => {
      const v = num(m, 'incompleteStandingEvents');
      if (v === null || v < SEVERITY_BANDS.stsIncompleteStandCount.mild) return null;
      return {
        severity: severityAbove(v, SEVERITY_BANDS.stsIncompleteStandCount),
        explanation: `${v} of 5 repetitions did not reach a confirmed fully upright position.`,
      };
    },
  },
  {
    id: 'STS-ASYMMETRY',
    sourceAssessment: 'sit-to-stand',
    themeId: 'sit-to-stand-control',
    label: 'Left-right knee movement difference',
    supportingMeasurementIds: ['leftRightKneeAngleDiffDeg'],
    evaluate: (m) => {
      const v = num(m, 'leftRightKneeAngleDiffDeg');
      if (v === null || Math.abs(v) < SEVERITY_BANDS.stsKneeAsymmetryDeg.mild) return null;
      return {
        severity: severityAbove(Math.abs(v), SEVERITY_BANDS.stsKneeAsymmetryDeg),
        explanation: `Left-right knee-angle difference averaged ${Math.abs(v).toFixed(0)} degrees between repetitions.`,
      };
    },
  },

  // --- Timed Up and Go ---
  {
    id: 'TUG-CHAIRRISE',
    sourceAssessment: 'timed-up-and-go',
    themeId: 'sit-to-stand-control',
    label: 'Prolonged chair-rise phase',
    supportingMeasurementIds: ['chairRiseTimeSeconds'],
    evaluate: (m) => {
      const v = num(m, 'chairRiseTimeSeconds');
      if (v === null || v < SEVERITY_BANDS.tugChairRiseSeconds.mild) return null;
      return {
        severity: severityAbove(v, SEVERITY_BANDS.tugChairRiseSeconds),
        explanation: `Rising from the chair took ${v.toFixed(1)}s before walking began.`,
      };
    },
  },
  {
    id: 'TUG-STEPCV',
    sourceAssessment: 'timed-up-and-go',
    themeId: 'gait-and-walking-consistency',
    label: 'Reduced step timing consistency',
    supportingMeasurementIds: ['stepTimingVariability'],
    evaluate: (m) => {
      const v = num(m, 'stepTimingVariability');
      if (v === null || v < SEVERITY_BANDS.tugStepTimingVariationCv.mild) return null;
      return {
        severity: severityAbove(v, SEVERITY_BANDS.tugStepTimingVariationCv),
        explanation: `Step timing varied between steps (coefficient of variation ${v.toFixed(2)}) during the walking phases.`,
      };
    },
  },
  {
    id: 'TUG-LATERAL',
    sourceAssessment: 'timed-up-and-go',
    themeId: 'gait-and-walking-consistency',
    label: 'Increased lateral body movement while walking',
    supportingMeasurementIds: ['lateralBodyCentreMovement'],
    evaluate: (m) => {
      const v = num(m, 'lateralBodyCentreMovement');
      if (v === null || v < SEVERITY_BANDS.tugLateralMovement.mild) return null;
      return {
        severity: severityAbove(v, SEVERITY_BANDS.tugLateralMovement),
        explanation: `Body-centre side-to-side movement while walking was ${v.toFixed(2)} normalised units.`,
      };
    },
  },
  {
    id: 'TUG-RETURN',
    sourceAssessment: 'timed-up-and-go',
    themeId: 'gait-and-walking-consistency',
    label: 'Slower return pace than outbound pace',
    supportingMeasurementIds: ['outboundWalkTimeSeconds', 'returnWalkTimeSeconds'],
    evaluate: (m) => {
      const out = num(m, 'outboundWalkTimeSeconds');
      const back = num(m, 'returnWalkTimeSeconds');
      if (out === null || back === null || back < out * TUG_SLOWER_RETURN_RATIO) return null;
      const ratio = back / out;
      return {
        severity: ratio >= 1.6 ? 'marked' : ratio >= 1.35 ? 'moderate' : 'mild',
        explanation: `Return walking phase (${back.toFixed(1)}s) was noticeably slower than the outbound phase (${out.toFixed(1)}s).`,
      };
    },
  },
  {
    id: 'TUG-TURN',
    // No validated exercise mapping exists for this theme in the current library -
    // intentionally demonstrates the "no validated mapping" recommendation-blocking rule.
    sourceAssessment: 'timed-up-and-go',
    themeId: 'turning-confidence-and-control',
    label: 'Extended turning time',
    supportingMeasurementIds: ['turnTimeSeconds'],
    evaluate: (m) => {
      const v = num(m, 'turnTimeSeconds');
      if (v === null || v < SEVERITY_BANDS.tugTurnTimeSeconds.mild) return null;
      return {
        severity: severityAbove(v, SEVERITY_BANDS.tugTurnTimeSeconds),
        explanation: `The turn took ${v.toFixed(1)}s to complete.`,
      };
    },
  },

  // --- Tandem Stance Balance Hold ---
  {
    id: 'TANDEM-SUPPORT',
    sourceAssessment: 'tandem-balance',
    themeId: 'static-balance-control',
    label: 'Support taken before target hold duration',
    supportingMeasurementIds: ['earlySupportTaken', 'totalUnsupportedHoldSeconds'],
    evaluate: (m) => {
      if (str(m, 'earlySupportTaken') !== 'yes') return null;
      const held = num(m, 'totalUnsupportedHoldSeconds') ?? 0;
      const fraction = held / TANDEM_BALANCE_THRESHOLDS.targetHoldSeconds;
      return {
        severity: severityBelow(fraction, TANDEM_EARLY_SUPPORT_BANDS),
        explanation: `Support was taken after ${held.toFixed(1)}s, before the ${TANDEM_BALANCE_THRESHOLDS.targetHoldSeconds}s target hold duration.`,
      };
    },
  },
  {
    id: 'TANDEM-FOOTMOVED',
    sourceAssessment: 'tandem-balance',
    themeId: 'static-balance-control',
    label: 'Foot repositioning during the hold',
    supportingMeasurementIds: ['footRepositioned'],
    evaluate: (m) => {
      if (str(m, 'footRepositioned') !== 'yes') return null;
      return { severity: 'mild', explanation: 'A foot repositioning (corrective step) event was observed during the hold.' };
    },
  },
  {
    id: 'TANDEM-SWAY',
    sourceAssessment: 'tandem-balance',
    themeId: 'static-balance-control',
    label: 'Increased hip-centre movement during the hold',
    supportingMeasurementIds: ['medialLateralSwayRange'],
    evaluate: (m) => {
      const v = num(m, 'medialLateralSwayRange');
      if (v === null || v < SEVERITY_BANDS.tandemSwayRange.mild) return null;
      return {
        severity: severityAbove(v, SEVERITY_BANDS.tandemSwayRange),
        explanation: `Side-to-side hip-centre movement during the hold was ${v.toFixed(2)} normalised units.`,
      };
    },
  },
];
