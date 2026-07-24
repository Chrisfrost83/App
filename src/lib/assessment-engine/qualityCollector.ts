import type { QualityFactors } from '@/types/metrics';
import type { TrackingFrame } from '@/lib/mediapipe/frameBus';
import type { RequiredLandmarkGroup } from '@/types/assessment';
import { checkRequiredGroups } from '@/lib/filtering/qualityFilter';

/**
 * Accumulates observable technical signals during a live assessment run so a
 * final QualityFactors object can be produced for the capture-quality
 * scorer. Camera-movement detection is a known v1 limitation (see README) -
 * it is conservatively left false rather than guessed.
 */
export class QualityCollector {
  private totalFrames = 0;
  private missingFrames = 0;
  private requiredGroupFailures = 0;
  private personLeftFrame = false;
  private visibilitySum = 0;
  private jitterSamples: number[] = [];
  private prevLandmarkPositions: { x: number; y: number }[] | null = null;
  private fpsSamples: number[] = [];

  constructor(private readonly requiredGroups: readonly RequiredLandmarkGroup[]) {}

  observe(frame: TrackingFrame): void {
    this.totalFrames += 1;
    this.fpsSamples.push(frame.fps);

    if (!frame.landmarks) {
      this.missingFrames += 1;
      this.personLeftFrame = true;
      return;
    }

    const { allSatisfied } = checkRequiredGroups(frame.landmarks, this.requiredGroups);
    if (!allSatisfied) this.requiredGroupFailures += 1;

    const avgVisibility = frame.landmarks.reduce((acc, l) => acc + (l.visibility ?? 0), 0) / frame.landmarks.length;
    this.visibilitySum += avgVisibility;

    if (this.prevLandmarkPositions) {
      let jitter = 0;
      for (let i = 0; i < frame.landmarks.length; i++) {
        const prev = this.prevLandmarkPositions[i];
        const curr = frame.landmarks[i];
        if (prev) jitter += Math.hypot(curr.x - prev.x, curr.y - prev.y);
      }
      this.jitterSamples.push(jitter / frame.landmarks.length);
    }
    this.prevLandmarkPositions = frame.landmarks.map((l) => ({ x: l.x, y: l.y }));
  }

  build(assessmentCompleted: boolean, manualCorrectionsMade: boolean): QualityFactors {
    const missingFramePercentage = this.totalFrames > 0 ? (this.missingFrames / this.totalFrames) * 100 : 100;
    const avgVisibility = this.totalFrames > 0 ? this.visibilitySum / Math.max(1, this.totalFrames - this.missingFrames) : 0;
    const avgFps = this.fpsSamples.length > 0 ? this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length : 0;
    const avgJitter = this.jitterSamples.length > 0 ? this.jitterSamples.reduce((a, b) => a + b, 0) / this.jitterSamples.length : 0;
    const requiredLandmarksVisible = this.totalFrames > 0 ? this.requiredGroupFailures / this.totalFrames < 0.2 : false;

    return {
      frameRate: avgFps,
      landmarkVisibilityAvg: avgVisibility,
      missingFramePercentage,
      cameraMovementDetected: false,
      personLeftFrame: this.personLeftFrame,
      jitterScore: Math.min(1, avgJitter * 20),
      requiredLandmarksVisible,
      keyEventConfidenceAvg: avgVisibility,
      assessmentCompleted,
      manualCorrectionsMade,
    };
  }
}
