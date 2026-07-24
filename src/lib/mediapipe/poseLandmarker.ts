import { FilesetResolver, PoseLandmarker, type PoseLandmarkerResult } from '@mediapipe/tasks-vision';
import { MEDIAPIPE_CONFIG } from '@/constants/mediapipe';
import type { NormalizedLandmarkSet, PoseFrameResult, WorldLandmarkSet } from '@/types/landmarks';

export type PoseLandmarkerDelegate = 'GPU' | 'CPU';

let cachedLandmarker: PoseLandmarker | null = null;
let cachedDelegate: PoseLandmarkerDelegate | null = null;

/**
 * Creates (or returns the cached) real Google MediaPipe Pose Landmarker task,
 * configured for VIDEO running mode against locally-hosted wasm and model
 * assets. Attempts GPU delegate first and falls back to CPU if GPU
 * initialisation fails (e.g. no WebGL support).
 */
export async function loadPoseLandmarker(): Promise<{ landmarker: PoseLandmarker; delegate: PoseLandmarkerDelegate }> {
  if (cachedLandmarker && cachedDelegate) {
    return { landmarker: cachedLandmarker, delegate: cachedDelegate };
  }

  const vision = await FilesetResolver.forVisionTasks(
    // FilesetResolver accepts a directory; it derives the .js/.wasm filenames itself,
    // so we point it at the directory containing our locally-hosted wasm assets.
    '/mediapipe/wasm'
  );

  for (const delegate of ['GPU', 'CPU'] as const) {
    try {
      const landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MEDIAPIPE_CONFIG.modelAssetPath,
          delegate,
        },
        runningMode: 'VIDEO',
        numPoses: MEDIAPIPE_CONFIG.numPoses,
        minPoseDetectionConfidence: MEDIAPIPE_CONFIG.minPoseDetectionConfidence,
        minPosePresenceConfidence: MEDIAPIPE_CONFIG.minPosePresenceConfidence,
        minTrackingConfidence: MEDIAPIPE_CONFIG.minTrackingConfidence,
        outputSegmentationMasks: false,
      });
      cachedLandmarker = landmarker;
      cachedDelegate = delegate;
      return { landmarker, delegate };
    } catch (err) {
      if (delegate === 'GPU') {
        console.warn('MediaPipe GPU delegate failed to initialise, falling back to CPU.', err);
        continue;
      }
      throw err;
    }
  }

  throw new Error('Failed to initialise MediaPipe Pose Landmarker on both GPU and CPU delegates.');
}

export function disposePoseLandmarker(): void {
  cachedLandmarker?.close();
  cachedLandmarker = null;
  cachedDelegate = null;
}

/** Runs inference on one video frame and normalises the result into our internal frame shape. */
export function detectPoseForVideoFrame(
  landmarker: PoseLandmarker,
  video: HTMLVideoElement,
  timestampMs: number
): PoseFrameResult {
  const start = performance.now();
  const result: PoseLandmarkerResult = landmarker.detectForVideo(video, timestampMs);
  const inferenceLatencyMs = performance.now() - start;

  const landmarks: NormalizedLandmarkSet | null = result.landmarks?.[0] ?? null;
  const worldLandmarks: WorldLandmarkSet | null = result.worldLandmarks?.[0] ?? null;

  return {
    timestampMs,
    landmarks,
    worldLandmarks,
    interpolated: false,
    inferenceLatencyMs,
  };
}
