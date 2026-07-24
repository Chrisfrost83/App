/**
 * Central configuration for every threshold used across camera positioning,
 * tracking quality, smoothing and assessment state machines. Nothing in the
 * detection code should hard-code a magic number that belongs here.
 */

export const TRACKING_THRESHOLDS = {
  /** MediaPipe visibility score (0-1) below which a landmark is treated as not reliably tracked. */
  minLandmarkVisibility: 0.5,
  /** MediaPipe presence score (0-1) below which a landmark is treated as not present in frame. */
  minLandmarkPresence: 0.5,
  /** Fraction of required landmarks that must pass visibility/presence checks. */
  minRequiredLandmarkFraction: 0.9,
  /** How many consecutive good frames are required before tracking is considered "stable". */
  stableFrameStreak: 15,
  /** Seconds of continuous good tracking required before an assessment may start. */
  preparationHoldSeconds: 2,
  /** Minimum acceptable frame rate (fps) for reliable assessment. */
  minFrameRate: 12,
  /** Frame-to-frame normalised displacement above which a single-frame jump is rejected as implausible. */
  maxPlausibleJumpPerFrame: 0.15,
  /** Maximum consecutive frames that may be bridged by short-gap interpolation. */
  maxInterpolationGapFrames: 5,
  /** Minimum fraction of the frame height the detected person should occupy. */
  minPersonFrameHeightFraction: 0.4,
  maxPersonFrameHeightFraction: 0.98,
} as const;

export const SMOOTHING = {
  /** Exponential moving average smoothing factor (0-1). Higher = less smoothing, more responsive. */
  emaAlpha: 0.4,
} as const;

export const SIT_TO_STAND_THRESHOLDS = {
  /** Knee angle (degrees) at or below which the person is considered seated. */
  seatedKneeAngleMax: 110,
  /** Knee angle (degrees) at or above which the person is considered standing/upright. */
  standingKneeAngleMin: 160,
  /** Minimum hip-midpoint vertical rise (normalised, fraction of frame height) to register as a rising transition. */
  minRiseDisplacement: 0.08,
  /** Minimum number of consecutive frames a state must persist before being confirmed. */
  minStateFramesForConfirmation: 4,
  /** Minimum duration (ms) a rep phase must last to be considered a real transition, not noise. */
  minPhaseDurationMs: 200,
  /** Countdown length before the timed sequence starts, seconds. */
  countdownSeconds: 3,
  requiredReps: 5,
} as const;

export const TUG_THRESHOLDS = {
  seatedKneeAngleMax: 110,
  standingKneeAngleMin: 160,
  /** Normalised horizontal displacement of the body centre per frame considered "walking". */
  minWalkingVelocity: 0.02,
  /** Degrees of cumulative facing-direction change considered a turn. */
  turnAngleThresholdDeg: 100,
  minStateFramesForConfirmation: 4,
  countdownSeconds: 3,
} as const;

export const TANDEM_BALANCE_THRESHOLDS = {
  /** Maximum normalised shoulder-midpoint movement per frame while "settled" before a hold can start. */
  settleMovementMax: 0.01,
  /** Frames of settled, low-movement tracking required before a hold auto-starts. */
  settleFrameStreak: 20,
  /** Target hold duration in seconds. */
  targetHoldSeconds: 10,
  /** Normalised horizontal foot separation change considered a foot-repositioning / step event. */
  footMovementThreshold: 0.04,
  countdownSeconds: 3,
} as const;

export const PERFORMANCE_THRESHOLDS = {
  /** Caps inference rate independent of display refresh rate, to bound CPU/GPU/battery cost. */
  targetInferenceFps: 24,
  /** Number of recent inference-latency samples averaged for performance monitoring. */
  latencyRollingWindow: 30,
  /** Rolling-average inference latency (ms) above which performance is considered degraded. */
  highLatencyMs: 80,
  /** Rolling-average fps below which performance is considered degraded (mirrors TRACKING_THRESHOLDS.minFrameRate). */
  lowFps: 12,
  /** Consecutive degraded readings required before surfacing a low-performance warning (avoids flicker on brief blips). */
  degradedReadingsBeforeWarning: 10,
  /** Camera constraints requested when the user opts to reduce quality for performance. */
  reducedQualityConstraints: { width: 640, height: 480 },
} as const;

export const REQUIRED_LANDMARK_GROUPS = {
  'sit-to-stand': ['shoulders', 'hips', 'knees', 'ankles'] as const,
  'timed-up-and-go': ['shoulders', 'hips', 'knees', 'ankles', 'heels', 'feet'] as const,
  'tandem-balance': ['shoulders', 'hips', 'knees', 'ankles', 'heels', 'feet'] as const,
};
