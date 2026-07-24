/**
 * Strongly typed mapping for the 33 MediaPipe Pose Landmarker landmarks.
 * Order and indexes match the official BlazePose / Pose Landmarker topology:
 * https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker
 */

export enum PoseLandmarkIndex {
  NOSE = 0,
  LEFT_EYE_INNER = 1,
  LEFT_EYE = 2,
  LEFT_EYE_OUTER = 3,
  RIGHT_EYE_INNER = 4,
  RIGHT_EYE = 5,
  RIGHT_EYE_OUTER = 6,
  LEFT_EAR = 7,
  RIGHT_EAR = 8,
  MOUTH_LEFT = 9,
  MOUTH_RIGHT = 10,
  LEFT_SHOULDER = 11,
  RIGHT_SHOULDER = 12,
  LEFT_ELBOW = 13,
  RIGHT_ELBOW = 14,
  LEFT_WRIST = 15,
  RIGHT_WRIST = 16,
  LEFT_PINKY = 17,
  RIGHT_PINKY = 18,
  LEFT_INDEX = 19,
  RIGHT_INDEX = 20,
  LEFT_THUMB = 21,
  RIGHT_THUMB = 22,
  LEFT_HIP = 23,
  RIGHT_HIP = 24,
  LEFT_KNEE = 25,
  RIGHT_KNEE = 26,
  LEFT_ANKLE = 27,
  RIGHT_ANKLE = 28,
  LEFT_HEEL = 29,
  RIGHT_HEEL = 30,
  LEFT_FOOT_INDEX = 31,
  RIGHT_FOOT_INDEX = 32,
}

export const POSE_LANDMARK_NAMES: Record<PoseLandmarkIndex, string> = {
  [PoseLandmarkIndex.NOSE]: 'nose',
  [PoseLandmarkIndex.LEFT_EYE_INNER]: 'left_eye_inner',
  [PoseLandmarkIndex.LEFT_EYE]: 'left_eye',
  [PoseLandmarkIndex.LEFT_EYE_OUTER]: 'left_eye_outer',
  [PoseLandmarkIndex.RIGHT_EYE_INNER]: 'right_eye_inner',
  [PoseLandmarkIndex.RIGHT_EYE]: 'right_eye',
  [PoseLandmarkIndex.RIGHT_EYE_OUTER]: 'right_eye_outer',
  [PoseLandmarkIndex.LEFT_EAR]: 'left_ear',
  [PoseLandmarkIndex.RIGHT_EAR]: 'right_ear',
  [PoseLandmarkIndex.MOUTH_LEFT]: 'mouth_left',
  [PoseLandmarkIndex.MOUTH_RIGHT]: 'mouth_right',
  [PoseLandmarkIndex.LEFT_SHOULDER]: 'left_shoulder',
  [PoseLandmarkIndex.RIGHT_SHOULDER]: 'right_shoulder',
  [PoseLandmarkIndex.LEFT_ELBOW]: 'left_elbow',
  [PoseLandmarkIndex.RIGHT_ELBOW]: 'right_elbow',
  [PoseLandmarkIndex.LEFT_WRIST]: 'left_wrist',
  [PoseLandmarkIndex.RIGHT_WRIST]: 'right_wrist',
  [PoseLandmarkIndex.LEFT_PINKY]: 'left_pinky',
  [PoseLandmarkIndex.RIGHT_PINKY]: 'right_pinky',
  [PoseLandmarkIndex.LEFT_INDEX]: 'left_index',
  [PoseLandmarkIndex.RIGHT_INDEX]: 'right_index',
  [PoseLandmarkIndex.LEFT_THUMB]: 'left_thumb',
  [PoseLandmarkIndex.RIGHT_THUMB]: 'right_thumb',
  [PoseLandmarkIndex.LEFT_HIP]: 'left_hip',
  [PoseLandmarkIndex.RIGHT_HIP]: 'right_hip',
  [PoseLandmarkIndex.LEFT_KNEE]: 'left_knee',
  [PoseLandmarkIndex.RIGHT_KNEE]: 'right_knee',
  [PoseLandmarkIndex.LEFT_ANKLE]: 'left_ankle',
  [PoseLandmarkIndex.RIGHT_ANKLE]: 'right_ankle',
  [PoseLandmarkIndex.LEFT_HEEL]: 'left_heel',
  [PoseLandmarkIndex.RIGHT_HEEL]: 'right_heel',
  [PoseLandmarkIndex.LEFT_FOOT_INDEX]: 'left_foot_index',
  [PoseLandmarkIndex.RIGHT_FOOT_INDEX]: 'right_foot_index',
};

export const POSE_LANDMARK_COUNT = 33;

/** Official MediaPipe Pose skeleton connections (pairs of landmark indexes). */
export const POSE_CONNECTIONS: ReadonlyArray<
  readonly [PoseLandmarkIndex, PoseLandmarkIndex]
> = [
  [PoseLandmarkIndex.NOSE, PoseLandmarkIndex.LEFT_EYE_INNER],
  [PoseLandmarkIndex.LEFT_EYE_INNER, PoseLandmarkIndex.LEFT_EYE],
  [PoseLandmarkIndex.LEFT_EYE, PoseLandmarkIndex.LEFT_EYE_OUTER],
  [PoseLandmarkIndex.LEFT_EYE_OUTER, PoseLandmarkIndex.LEFT_EAR],
  [PoseLandmarkIndex.NOSE, PoseLandmarkIndex.RIGHT_EYE_INNER],
  [PoseLandmarkIndex.RIGHT_EYE_INNER, PoseLandmarkIndex.RIGHT_EYE],
  [PoseLandmarkIndex.RIGHT_EYE, PoseLandmarkIndex.RIGHT_EYE_OUTER],
  [PoseLandmarkIndex.RIGHT_EYE_OUTER, PoseLandmarkIndex.RIGHT_EAR],
  [PoseLandmarkIndex.MOUTH_LEFT, PoseLandmarkIndex.MOUTH_RIGHT],
  [PoseLandmarkIndex.LEFT_SHOULDER, PoseLandmarkIndex.RIGHT_SHOULDER],
  [PoseLandmarkIndex.LEFT_SHOULDER, PoseLandmarkIndex.LEFT_ELBOW],
  [PoseLandmarkIndex.LEFT_ELBOW, PoseLandmarkIndex.LEFT_WRIST],
  [PoseLandmarkIndex.LEFT_WRIST, PoseLandmarkIndex.LEFT_PINKY],
  [PoseLandmarkIndex.LEFT_WRIST, PoseLandmarkIndex.LEFT_INDEX],
  [PoseLandmarkIndex.LEFT_WRIST, PoseLandmarkIndex.LEFT_THUMB],
  [PoseLandmarkIndex.LEFT_PINKY, PoseLandmarkIndex.LEFT_INDEX],
  [PoseLandmarkIndex.RIGHT_SHOULDER, PoseLandmarkIndex.RIGHT_ELBOW],
  [PoseLandmarkIndex.RIGHT_ELBOW, PoseLandmarkIndex.RIGHT_WRIST],
  [PoseLandmarkIndex.RIGHT_WRIST, PoseLandmarkIndex.RIGHT_PINKY],
  [PoseLandmarkIndex.RIGHT_WRIST, PoseLandmarkIndex.RIGHT_INDEX],
  [PoseLandmarkIndex.RIGHT_WRIST, PoseLandmarkIndex.RIGHT_THUMB],
  [PoseLandmarkIndex.RIGHT_PINKY, PoseLandmarkIndex.RIGHT_INDEX],
  [PoseLandmarkIndex.LEFT_SHOULDER, PoseLandmarkIndex.LEFT_HIP],
  [PoseLandmarkIndex.RIGHT_SHOULDER, PoseLandmarkIndex.RIGHT_HIP],
  [PoseLandmarkIndex.LEFT_HIP, PoseLandmarkIndex.RIGHT_HIP],
  [PoseLandmarkIndex.LEFT_HIP, PoseLandmarkIndex.LEFT_KNEE],
  [PoseLandmarkIndex.LEFT_KNEE, PoseLandmarkIndex.LEFT_ANKLE],
  [PoseLandmarkIndex.LEFT_ANKLE, PoseLandmarkIndex.LEFT_HEEL],
  [PoseLandmarkIndex.LEFT_HEEL, PoseLandmarkIndex.LEFT_FOOT_INDEX],
  [PoseLandmarkIndex.LEFT_ANKLE, PoseLandmarkIndex.LEFT_FOOT_INDEX],
  [PoseLandmarkIndex.RIGHT_HIP, PoseLandmarkIndex.RIGHT_KNEE],
  [PoseLandmarkIndex.RIGHT_KNEE, PoseLandmarkIndex.RIGHT_ANKLE],
  [PoseLandmarkIndex.RIGHT_ANKLE, PoseLandmarkIndex.RIGHT_HEEL],
  [PoseLandmarkIndex.RIGHT_HEEL, PoseLandmarkIndex.RIGHT_FOOT_INDEX],
  [PoseLandmarkIndex.RIGHT_ANKLE, PoseLandmarkIndex.RIGHT_FOOT_INDEX],
];

/** A single landmark in normalised [0,1] image space, as returned by MediaPipe. */
export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
  presence?: number;
}

/** A single landmark in MediaPipe's estimated world-coordinate space (metres, hip-relative). */
export interface WorldLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
  presence?: number;
}

export type NormalizedLandmarkSet = NormalizedLandmark[];
export type WorldLandmarkSet = WorldLandmark[];

/** Result of one processed video frame from the Pose Landmarker. */
export interface PoseFrameResult {
  /** Capture timestamp in milliseconds, from performance.now() at frame acquisition. */
  timestampMs: number;
  /** Normalised image-space landmarks (0..1 relative to frame width/height), or null if no person detected. */
  landmarks: NormalizedLandmarkSet | null;
  /** MediaPipe world-space landmark estimate in metres relative to the hip centre, or null if unavailable. */
  worldLandmarks: WorldLandmarkSet | null;
  /** True if this frame was interpolated/held over from a previous valid frame rather than a fresh detection. */
  interpolated: boolean;
  /** Wall-clock inference latency for this frame, in milliseconds. */
  inferenceLatencyMs: number;
}

export function landmarkName(index: PoseLandmarkIndex): string {
  return POSE_LANDMARK_NAMES[index];
}
