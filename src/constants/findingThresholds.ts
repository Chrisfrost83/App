/**
 * Deterministic thresholds for the findings-derivation rule engine
 * (src/lib/findings-engine/rules.ts). Every rule's trigger point and
 * severity bands live here, not buried in code, so they can be reviewed and
 * versioned independently of the detection logic itself.
 */
export const FINDING_RULES_VERSION = '1.0.0';

/** Pose-tracking confidence: below this fraction of tracked (non-interpolated, quality) frames, findings from that assessment are capped at 'low' confidence. */
export const POSE_CONFIDENCE_THRESHOLDS = {
  highMin: 0.85,
  moderateMin: 0.6,
} as const;

/**
 * Each rule's magnitude bands: `mild` starts at the same point the
 * underlying assessment engine already uses to raise the observation,
 * `moderate`/`marked` are proportionally further past it.
 */
export const SEVERITY_BANDS = {
  stsRisingTimeSeconds: { mild: 1.6, moderate: 2.2, marked: 3.0 },
  stsRepDurationVariationCv: { mild: 0.3, moderate: 0.4, marked: 0.55 },
  stsTrunkLeanDeg: { mild: 30, moderate: 40, marked: 50 },
  stsIncompleteStandCount: { mild: 1, moderate: 2, marked: 3 },
  stsKneeAsymmetryDeg: { mild: 12, moderate: 18, marked: 25 },
  tugChairRiseSeconds: { mild: 3, moderate: 4.5, marked: 6 },
  tugStepTimingVariationCv: { mild: 0.3, moderate: 0.4, marked: 0.55 },
  tugLateralMovement: { mild: 0.12, moderate: 0.18, marked: 0.26 },
  tugTurnTimeSeconds: { mild: 3, moderate: 4.5, marked: 6 },
  tandemSwayRange: { mild: 0.05, moderate: 0.08, marked: 0.12 },
} as const;

/** returnWalkTimeSeconds must exceed outboundWalkTimeSeconds by at least this ratio to register the "slower return" finding. */
export const TUG_SLOWER_RETURN_RATIO = 1.2;

/** Fraction of the target hold duration reached before support was taken; used to grade tandem-balance early-support severity. */
export const TANDEM_EARLY_SUPPORT_BANDS = { markedBelow: 0.4, moderateBelow: 0.75 } as const;
