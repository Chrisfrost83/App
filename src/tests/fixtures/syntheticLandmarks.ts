import { PoseLandmarkIndex, POSE_LANDMARK_COUNT, type NormalizedLandmarkSet } from '@/types/landmarks';

/**
 * Builds a synthetic 33-point landmark set for algorithm testing only. These
 * sequences are never used as real application results (spec section 23).
 */
export function buildLandmarkSet(overrides: Partial<Record<PoseLandmarkIndex, { x: number; y: number; z?: number; visibility?: number }>>): NormalizedLandmarkSet {
  const set: NormalizedLandmarkSet = [];
  for (let i = 0; i < POSE_LANDMARK_COUNT; i++) {
    const override = overrides[i as PoseLandmarkIndex];
    set.push({
      x: override?.x ?? 0.5,
      y: override?.y ?? 0.5,
      z: override?.z ?? 0,
      visibility: override?.visibility ?? 0.95,
      presence: 0.95,
    });
  }
  return set;
}

/**
 * A seated pose: hips low, knees clearly bent (~65 degrees) by offsetting the
 * knee forward of the hip-ankle line, ankles below knees.
 */
export function seatedPose(): NormalizedLandmarkSet {
  return buildLandmarkSet({
    [PoseLandmarkIndex.LEFT_SHOULDER]: { x: 0.45, y: 0.35 },
    [PoseLandmarkIndex.RIGHT_SHOULDER]: { x: 0.55, y: 0.35 },
    [PoseLandmarkIndex.LEFT_HIP]: { x: 0.46, y: 0.55 },
    [PoseLandmarkIndex.RIGHT_HIP]: { x: 0.54, y: 0.55 },
    [PoseLandmarkIndex.LEFT_KNEE]: { x: 0.56, y: 0.62 },
    [PoseLandmarkIndex.RIGHT_KNEE]: { x: 0.64, y: 0.62 },
    [PoseLandmarkIndex.LEFT_ANKLE]: { x: 0.46, y: 0.68 },
    [PoseLandmarkIndex.RIGHT_ANKLE]: { x: 0.54, y: 0.68 },
    [PoseLandmarkIndex.LEFT_HEEL]: { x: 0.46, y: 0.7 },
    [PoseLandmarkIndex.RIGHT_HEEL]: { x: 0.54, y: 0.7 },
    [PoseLandmarkIndex.LEFT_FOOT_INDEX]: { x: 0.46, y: 0.7 },
    [PoseLandmarkIndex.RIGHT_FOOT_INDEX]: { x: 0.54, y: 0.7 },
    [PoseLandmarkIndex.LEFT_WRIST]: { x: 0.4, y: 0.5 },
    [PoseLandmarkIndex.RIGHT_WRIST]: { x: 0.6, y: 0.5 },
  });
}

/** A standing pose: hips high, knees ~straight, aligned above ankles. */
export function standingPose(): NormalizedLandmarkSet {
  return buildLandmarkSet({
    [PoseLandmarkIndex.LEFT_SHOULDER]: { x: 0.46, y: 0.2 },
    [PoseLandmarkIndex.RIGHT_SHOULDER]: { x: 0.54, y: 0.2 },
    [PoseLandmarkIndex.LEFT_HIP]: { x: 0.46, y: 0.42 },
    [PoseLandmarkIndex.RIGHT_HIP]: { x: 0.54, y: 0.42 },
    [PoseLandmarkIndex.LEFT_KNEE]: { x: 0.46, y: 0.62 },
    [PoseLandmarkIndex.RIGHT_KNEE]: { x: 0.54, y: 0.62 },
    [PoseLandmarkIndex.LEFT_ANKLE]: { x: 0.46, y: 0.85 },
    [PoseLandmarkIndex.RIGHT_ANKLE]: { x: 0.54, y: 0.85 },
    [PoseLandmarkIndex.LEFT_HEEL]: { x: 0.46, y: 0.88 },
    [PoseLandmarkIndex.RIGHT_HEEL]: { x: 0.54, y: 0.88 },
    [PoseLandmarkIndex.LEFT_FOOT_INDEX]: { x: 0.46, y: 0.88 },
    [PoseLandmarkIndex.RIGHT_FOOT_INDEX]: { x: 0.54, y: 0.88 },
    [PoseLandmarkIndex.LEFT_WRIST]: { x: 0.42, y: 0.4 },
    [PoseLandmarkIndex.RIGHT_WRIST]: { x: 0.58, y: 0.4 },
  });
}

/** Rigidly translates every landmark's x coordinate by dx, preserving all joint angles. */
export function translateLandmarksX(set: NormalizedLandmarkSet, dx: number): NormalizedLandmarkSet {
  return set.map((lm) => ({ ...lm, x: lm.x + dx }));
}

/** Linear interpolation between two landmark sets, for building smooth synthetic transitions. */
export function lerpLandmarks(a: NormalizedLandmarkSet, b: NormalizedLandmarkSet, t: number): NormalizedLandmarkSet {
  return a.map((lm, i) => ({
    x: lm.x + (b[i].x - lm.x) * t,
    y: lm.y + (b[i].y - lm.y) * t,
    z: lm.z + (b[i].z - lm.z) * t,
    visibility: lm.visibility,
    presence: lm.presence,
  }));
}
