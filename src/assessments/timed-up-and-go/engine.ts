import { PoseLandmarkIndex, type NormalizedLandmarkSet } from '@/types/landmarks';
import type { AssessmentEvent, MovementObservation } from '@/types/assessment';
import { goodMetric, limitedMetric, unavailableMetric, type Metric } from '@/types/metrics';
import { kneeAngle, midpoint2D } from '@/lib/geometry';
import { findPeaks, temporalConsistency, velocity } from '@/lib/geometry/kinematics';
import { medialLateralSwayRange } from '@/lib/geometry/sway';
import { TUG_THRESHOLDS } from '@/constants/thresholds';
import type { TugPhase, TugPhaseTimestamps, TugSnapshot } from './types';

interface FrameInput {
  landmarks: NormalizedLandmarkSet | null;
  timestampMs: number;
  interpolated: boolean;
  gapTooLongForEvents: boolean;
}

const T = TUG_THRESHOLDS;
const DIRECTION_CONFIRM_FRAMES = 5;

/**
 * Real-time state machine for the Timed Up and Go assessment. Uses knee
 * angle for sit/stand classification and hip-midpoint horizontal velocity to
 * infer walking direction and turning, since a monocular camera cannot
 * directly resolve exact travel distance or body rotation (spec section 10).
 */
export class TimedUpAndGoEngine {
  private phase: TugPhase = 'SEATED_START';
  private timestamps: TugPhaseTimestamps = {
    seatedStartMs: null,
    risingStartMs: null,
    standingConfirmedMs: null,
    walkingOutStartMs: null,
    turnStartMs: null,
    turnEndMs: null,
    walkingBackStartMs: null,
    approachingChairMs: null,
    loweringStartMs: null,
    seatedFinishMs: null,
  };

  private events: AssessmentEvent[] = [];
  private eventCounter = 0;
  private lastGoodFrameMs: number | null = null;
  private invalidReason: string | null = null;

  private candidatePhase: TugPhase | null = null;
  private candidateFrameCount = 0;

  private outboundStartX: number | null = null;
  private prevHipX: number | null = null;
  private prevHipT: number | null = null;
  private velocityHistory: { t: number; v: number }[] = [];
  private outboundDirection: 1 | -1 | null = null;
  private consistentDirectionFrames = 0;

  private ankleYHistory: { t: number; y: number }[] = [];
  private hipXTrace: { x: number }[] = [];
  private wristYHistory: number[] = [];

  private trackedFrames = 0;
  private interpolatedFrames = 0;

  private pushEvent(type: string, timestampMs: number, note?: string) {
    this.events.push({ id: `tug-${this.eventCounter++}`, type, timestampMs, source: 'auto', note });
  }

  processFrame(frame: FrameInput): void {
    if (['COMPLETE', 'INVALID', 'STOPPED'].includes(this.phase)) return;
    if (this.timestamps.seatedStartMs === null) this.timestamps.seatedStartMs = frame.timestampMs;

    if (!frame.landmarks || frame.gapTooLongForEvents) {
      if (this.lastGoodFrameMs !== null && frame.timestampMs - this.lastGoodFrameMs > 3000) {
        this.invalidReason = 'Tracking was lost for too long during the assessment.';
        this.phase = 'INVALID';
      }
      return;
    }

    this.trackedFrames += 1;
    if (frame.interpolated) this.interpolatedFrames += 1;
    this.lastGoodFrameMs = frame.timestampMs;

    const lm = frame.landmarks;
    const leftHip = lm[PoseLandmarkIndex.LEFT_HIP];
    const rightHip = lm[PoseLandmarkIndex.RIGHT_HIP];
    const leftShoulder = lm[PoseLandmarkIndex.LEFT_SHOULDER];
    const rightShoulder = lm[PoseLandmarkIndex.RIGHT_SHOULDER];
    const leftKnee = lm[PoseLandmarkIndex.LEFT_KNEE];
    const rightKnee = lm[PoseLandmarkIndex.RIGHT_KNEE];
    const leftAnkle = lm[PoseLandmarkIndex.LEFT_ANKLE];
    const rightAnkle = lm[PoseLandmarkIndex.RIGHT_ANKLE];
    if (!leftHip || !rightHip || !leftShoulder || !rightShoulder || !leftKnee || !rightKnee || !leftAnkle || !rightAnkle) return;

    const hipMid = midpoint2D(leftHip, rightHip);
    const leftKneeAngle = kneeAngle(leftHip, leftKnee, leftAnkle);
    const rightKneeAngle = kneeAngle(rightHip, rightKnee, rightAnkle);
    const avgKneeAngle = leftKneeAngle !== null && rightKneeAngle !== null ? (leftKneeAngle + rightKneeAngle) / 2 : leftKneeAngle ?? rightKneeAngle;

    let hipVelocity: number | null = null;
    if (this.prevHipX !== null && this.prevHipT !== null) {
      hipVelocity = velocity({ t: this.prevHipT, value: this.prevHipX }, { t: frame.timestampMs, value: hipMid.x });
    }
    this.prevHipX = hipMid.x;
    this.prevHipT = frame.timestampMs;
    if (hipVelocity !== null) {
      this.velocityHistory.push({ t: frame.timestampMs, v: hipVelocity });
    }
    this.hipXTrace.push({ x: hipMid.x });

    const isWalkingPhase = this.phase === 'WALKING_OUT' || this.phase === 'TURNING' || this.phase === 'WALKING_BACK';
    if (isWalkingPhase) {
      this.ankleYHistory.push({ t: frame.timestampMs, y: (leftAnkle.y + rightAnkle.y) / 2 });
      const leftWrist = lm[PoseLandmarkIndex.LEFT_WRIST];
      const rightWrist = lm[PoseLandmarkIndex.RIGHT_WRIST];
      if (leftWrist && rightWrist) this.wristYHistory.push((leftWrist.y + rightWrist.y) / 2);
    }

    switch (this.phase) {
      case 'SEATED_START': {
        if (avgKneeAngle !== null && avgKneeAngle > T.seatedKneeAngleMax) {
          this.timestamps.risingStartMs = frame.timestampMs;
          this.phase = 'RISING';
          this.pushEvent('rising-start', frame.timestampMs);
        }
        return;
      }
      case 'RISING': {
        if (avgKneeAngle !== null && avgKneeAngle >= T.standingKneeAngleMin) {
          this.confirm('WALKING_OUT', frame.timestampMs, () => {
            this.timestamps.standingConfirmedMs = frame.timestampMs;
            this.timestamps.walkingOutStartMs = frame.timestampMs;
            this.outboundStartX = hipMid.x;
            this.pushEvent('standing-confirmed', frame.timestampMs);
            this.pushEvent('walking-out-start', frame.timestampMs);
          });
        }
        return;
      }
      case 'WALKING_OUT': {
        if (hipVelocity !== null && Math.abs(hipVelocity) > T.minWalkingVelocity) {
          const dir: 1 | -1 = hipVelocity > 0 ? 1 : -1;
          if (this.outboundDirection === null) this.outboundDirection = dir;
          if (dir !== this.outboundDirection) {
            this.consistentDirectionFrames += 1;
            if (this.consistentDirectionFrames >= DIRECTION_CONFIRM_FRAMES) {
              this.timestamps.turnStartMs = frame.timestampMs;
              this.timestamps.turnEndMs = frame.timestampMs;
              this.phase = 'TURNING';
              this.pushEvent('turn-start', frame.timestampMs);
              this.consistentDirectionFrames = 0;
            }
          } else {
            this.consistentDirectionFrames = 0;
          }
        }
        return;
      }
      case 'TURNING': {
        if (hipVelocity !== null && Math.abs(hipVelocity) > T.minWalkingVelocity && this.outboundDirection !== null) {
          const dir: 1 | -1 = hipVelocity > 0 ? 1 : -1;
          if (dir !== this.outboundDirection) {
            this.consistentDirectionFrames += 1;
            if (this.consistentDirectionFrames >= DIRECTION_CONFIRM_FRAMES) {
              this.timestamps.turnEndMs = frame.timestampMs;
              this.timestamps.walkingBackStartMs = frame.timestampMs;
              this.phase = 'WALKING_BACK';
              this.pushEvent('turn-end', frame.timestampMs);
              this.pushEvent('walking-back-start', frame.timestampMs);
              this.consistentDirectionFrames = 0;
            }
          } else {
            this.consistentDirectionFrames = 0;
          }
        }
        return;
      }
      case 'WALKING_BACK': {
        if (this.outboundStartX !== null && Math.abs(hipMid.x - this.outboundStartX) < 0.08) {
          this.timestamps.approachingChairMs = frame.timestampMs;
          this.phase = 'APPROACHING_CHAIR';
          this.pushEvent('approaching-chair', frame.timestampMs);
        }
        return;
      }
      case 'APPROACHING_CHAIR': {
        if (avgKneeAngle !== null && avgKneeAngle < T.standingKneeAngleMin) {
          this.timestamps.loweringStartMs = frame.timestampMs;
          this.phase = 'LOWERING';
          this.pushEvent('lowering-start', frame.timestampMs);
        }
        return;
      }
      case 'LOWERING': {
        if (avgKneeAngle !== null && avgKneeAngle <= T.seatedKneeAngleMax) {
          this.confirm('SEATED_FINISH', frame.timestampMs, () => {
            this.timestamps.seatedFinishMs = frame.timestampMs;
            this.phase = 'COMPLETE';
            this.pushEvent('assessment-complete', frame.timestampMs);
          });
        }
        return;
      }
      default:
        return;
    }
  }

  private confirm(next: TugPhase, timestampMs: number, onConfirm: () => void): void {
    if (this.candidatePhase !== next) {
      this.candidatePhase = next;
      this.candidateFrameCount = 1;
      return;
    }
    this.candidateFrameCount += 1;
    if (this.candidateFrameCount >= T.minStateFramesForConfirmation) {
      this.candidatePhase = null;
      this.phase = next;
      onConfirm();
    }
  }

  stop(): void {
    this.phase = 'STOPPED';
    this.pushEvent('stopped', this.lastGoodFrameMs ?? Date.now());
  }

  getSnapshot(): TugSnapshot {
    const elapsedMs =
      this.timestamps.risingStartMs !== null
        ? (this.lastGoodFrameMs ?? this.timestamps.risingStartMs) - this.timestamps.risingStartMs
        : 0;
    return { phase: this.phase, elapsedMs };
  }

  isComplete(): boolean {
    return this.phase === 'COMPLETE';
  }
  isInvalid(): boolean {
    return this.phase === 'INVALID';
  }
  getInvalidReason(): string | null {
    return this.invalidReason;
  }
  getEvents(): AssessmentEvent[] {
    return this.events;
  }

  computeMetrics(): { metrics: Record<string, Metric<number | string>>; observations: MovementObservation[] } {
    const metrics: Record<string, Metric<number | string>> = {};
    const observations: MovementObservation[] = [];
    const ts = this.timestamps;
    const trackedFraction = this.trackedFrames > 0 ? 1 - this.interpolatedFrames / this.trackedFrames : 0;

    if (ts.risingStartMs !== null && ts.seatedFinishMs !== null) {
      metrics.totalTimeSeconds = goodMetric((ts.seatedFinishMs - ts.risingStartMs) / 1000, 'seconds');
    } else {
      metrics.totalTimeSeconds = unavailableMetric('seconds', 'Assessment did not complete.');
    }

    metrics.chairRiseTimeSeconds =
      ts.risingStartMs !== null && ts.standingConfirmedMs !== null
        ? goodMetric((ts.standingConfirmedMs - ts.risingStartMs) / 1000, 'seconds')
        : unavailableMetric('seconds', 'Chair-rise phase not clearly detected.');

    metrics.outboundWalkTimeSeconds =
      ts.walkingOutStartMs !== null && ts.turnStartMs !== null
        ? goodMetric((ts.turnStartMs - ts.walkingOutStartMs) / 1000, 'seconds')
        : unavailableMetric('seconds', 'Outbound walking phase not clearly detected.');

    metrics.turnTimeSeconds =
      ts.turnStartMs !== null && ts.turnEndMs !== null
        ? goodMetric((ts.turnEndMs - ts.turnStartMs) / 1000, 'seconds')
        : unavailableMetric('seconds', 'Turn not clearly detected.');

    metrics.returnWalkTimeSeconds =
      ts.walkingBackStartMs !== null && ts.approachingChairMs !== null
        ? goodMetric((ts.approachingChairMs - ts.walkingBackStartMs) / 1000, 'seconds')
        : unavailableMetric('seconds', 'Return walking phase not clearly detected.');

    metrics.finalSittingTimeSeconds =
      ts.loweringStartMs !== null && ts.seatedFinishMs !== null
        ? goodMetric((ts.seatedFinishMs - ts.loweringStartMs) / 1000, 'seconds')
        : unavailableMetric('seconds', 'Final sitting phase not clearly detected.');

    const ankleYs = this.ankleYHistory.map((s) => s.y);
    const peaks = findPeaks(ankleYs, 0.01);
    const minima = findPeaks(
      ankleYs.map((v) => -v),
      0.01
    );
    const stepEvents = [...peaks, ...minima].sort((a, b) => a - b);
    metrics.estimatedStepCount = stepEvents.length > 0 ? limitedMetric(stepEvents.length, 'steps', 'Estimated from vertical ankle-motion peaks; not a calibrated gait measurement.') : unavailableMetric('steps', 'Insufficient ankle-motion data.');

    const walkDurationSeconds =
      ts.walkingOutStartMs !== null && ts.approachingChairMs !== null ? (ts.approachingChairMs - ts.walkingOutStartMs) / 1000 : null;
    metrics.walkingPhaseDurationSeconds = walkDurationSeconds !== null ? goodMetric(walkDurationSeconds, 'seconds') : unavailableMetric('seconds', 'Walking phase not clearly detected.');

    if (walkDurationSeconds && stepEvents.length > 1) {
      metrics.estimatedCadenceStepsPerMinute = limitedMetric((stepEvents.length / walkDurationSeconds) * 60, 'steps/min', 'Derived from an estimated step count; not clinically calibrated.');
    } else {
      metrics.estimatedCadenceStepsPerMinute = unavailableMetric('steps/min', 'Not enough detected steps.');
    }

    const stepIntervals: number[] = [];
    for (let i = 1; i < stepEvents.length; i++) {
      const t1 = this.ankleYHistory[stepEvents[i - 1]]?.t;
      const t2 = this.ankleYHistory[stepEvents[i]]?.t;
      if (t1 !== undefined && t2 !== undefined) stepIntervals.push(t2 - t1);
    }
    const stepCv = temporalConsistency(stepIntervals);
    metrics.stepTimingVariability = stepCv !== null ? limitedMetric(stepCv, 'coefficient of variation', 'Estimated from a short walking distance.') : unavailableMetric('coefficient of variation', 'Not enough detected steps.');

    const lateralSway = medialLateralSwayRange(this.hipXTrace.map((p) => ({ x: p.x, y: 0 })));
    metrics.lateralBodyCentreMovement = goodMetric(lateralSway, 'normalised units');

    const armSwingRange = this.wristYHistory.length > 0 ? Math.max(...this.wristYHistory) - Math.min(...this.wristYHistory) : null;
    metrics.armSwingAmplitudeEstimate = armSwingRange !== null ? limitedMetric(armSwingRange, 'normalised units', 'Image-space estimate, not a calibrated measurement.') : unavailableMetric('normalised units', 'Wrist tracking unavailable during walking.');

    metrics.trackingCompletenessFraction = goodMetric(Math.round(trackedFraction * 100) / 100, 'fraction');

    const chairRise = metrics.chairRiseTimeSeconds.value as number | null;
    if (chairRise !== null && chairRise > 3) {
      observations.push({ id: 'prolonged-chair-rise', text: 'Prolonged chair-rise phase observed.', evidenceMetricIds: ['chairRiseTimeSeconds'] });
    }
    const turnTime = metrics.turnTimeSeconds.value as number | null;
    if (turnTime !== null && turnTime > 3) {
      observations.push({ id: 'extended-turn', text: 'Extended turning time observed.', evidenceMetricIds: ['turnTimeSeconds'] });
    }
    if (stepCv !== null && stepCv > 0.3) {
      observations.push({ id: 'step-consistency', text: 'Reduced step timing consistency observed during the walking phases.', evidenceMetricIds: ['stepTimingVariability'] });
    }
    if (lateralSway > 0.12) {
      observations.push({ id: 'lateral-trunk', text: 'Increased lateral body movement observed while walking.', evidenceMetricIds: ['lateralBodyCentreMovement'] });
    }
    const outboundT = metrics.outboundWalkTimeSeconds.value as number | null;
    const returnT = metrics.returnWalkTimeSeconds.value as number | null;
    if (outboundT !== null && returnT !== null && returnT > outboundT * 1.2) {
      observations.push({ id: 'slower-return', text: 'Return walking pace was slower than the outbound pace.', evidenceMetricIds: ['outboundWalkTimeSeconds', 'returnWalkTimeSeconds'] });
    }
    if (trackedFraction < 0.85) {
      observations.push({ id: 'tracking-quality', text: 'Tracking quality was insufficient for some metrics during this assessment.', evidenceMetricIds: ['trackingCompletenessFraction'] });
    }

    return { metrics, observations };
  }
}
