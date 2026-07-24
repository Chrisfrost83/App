/**
 * Single source of truth for the application's intended-purpose statement.
 * Any change here should be reviewed before a pilot or commercial deployment.
 * See AGENTS spec sections 25-26.
 */
export const INTENDED_PURPOSE_STATEMENT = `
Movement Intelligence is a technical-feasibility research prototype. It uses a
standard webcam and the official Google MediaPipe Pose Landmarker to observe
and describe structured movement during three short activities: a sit-to-stand
sequence, a timed up-and-go walk, and a tandem-stance balance hold.

It produces camera-derived movement observations and offers general exercise
practice suggestions from a fixed, curated library. It does not diagnose any
condition, does not calculate or predict falls risk, does not identify
disease, and does not prescribe medical treatment. It is not a substitute for
assessment by a qualified healthcare professional such as a physiotherapist.
`.trim();

export const FORBIDDEN_CLAIM_TERMS = [
  'diagnos',
  'fall risk',
  'predicts falls',
  'prevents falls',
  'frail',
  'impaired',
  'pathological',
  'abnormal',
  'prescribe',
  'clinically validated',
] as const;

export const APP_VERSION = '0.1.0-prototype';
export const MODEL_CONFIGURATION_VERSION = 'pose_landmarker_lite-2024.09-1pose-video';
