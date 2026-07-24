/** Local, self-hosted MediaPipe asset locations. No runtime CDN dependency. */
export const MEDIAPIPE_CONFIG = {
  wasmLoaderPath: '/mediapipe/wasm/vision_wasm_internal.js',
  wasmBinaryPath: '/mediapipe/wasm/vision_wasm_internal.wasm',
  modelAssetPath: '/models/pose_landmarker_lite.task',
  numPoses: 1,
  minPoseDetectionConfidence: 0.5,
  minPosePresenceConfidence: 0.5,
  minTrackingConfidence: 0.5,
} as const;
