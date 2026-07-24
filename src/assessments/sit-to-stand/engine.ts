import { PoseLandmarkIndex, type NormalizedLandmarkSet } from '@/types/landmarks';
import type { AssessmentEvent, MovementObservation } from '@/types/assessment';
import { goodMetric, limitedMetric, unavailableMetric, type Metric } from '@/types/metrics';
import { kneeAngle, leftRightDifference, midpoint2D, trunkAngle } from '@/lib/geometry';
import { temporalConsistency } from '@/lib/geometry/kinematics';
import { SIT_TO_STAND_THRESHOLDS } from '@/constants/thresholds';
import type { SitToStandOptions, SitToStandPhase, SitToStandRep, SitToStandSnapshot } from './types';

interface FrameInput {
  landmarks: NormalizedLandmarkSet | null;
  timestampMs: number;
  interpolated: boolean;
  gapTooLongForEvents: boolean;
}

const T = SIT_TO_STAND_THRESHOLDS;

/**
 * Real-time state machine for the Five-Times Sit-to-Stand assessment.
 * Uses knee angle (primary), hip vertical position and trunk angle
 * (secondary) with multi-frame hysteresis so a single noisy frame cannot
 * register a repetition. See spec section 9.
 */
export class SitToStandEngine {
  private phase: SitToStandPhase = 'SEATED_START';
  private candidatePhase: SitToStandPhase | null = null;
  private candidateSinceMs = 0;
  private candidateFrameCount = 0;

  private startTimeMs: number | null = null;
  private endTimeMs: number | null = null;
  private reps: SitToStandRep[] = [];
  private currentRep: SitToStandRep | null = null;
  private events: AssessmentEvent[] = [];
  private eventCounter = 0;

  private lastGoodFrameMs: number | null = null;
  private invalidReason: string | null = null;
  private stopped = false;
  private currentTrunkLeanDeg: number | null = null;
  private trackedFrames = 0;
  private interpolatedFrames = 0;

  constructor(private readonly options: SitToStandOptions, private readonly requiredReps: number = T.requiredReps) {}

  private pushEvent(type: string, timestampMs: number, note?: string) {
    this.events.push({ id: `stst-${this.eventCounter++}`, type, timestampMs, source: 'auto', note });
  }

  processFrame(frame: FrameInput): void {
    if (this.phase === 'COMPLETE' || this.phase === 'INVALID' || this.phase === 'STOPPED') return;

    if (this.startTimeMs === null) this.startTimeMs = frame.timestampMs;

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
    if (!leftHip || !rightHip || !leftShoulder || !rightShoulder || !leftKnee || !rightKnee || !leftAnkle || !rightAnkle) {
      return;
    }

    const hipMid = midpoint2D(leftHip, rightHip);
    const shoulderMid = midpoint2D(leftShoulder, rightShoulder);
    const leftKneeAngle = kneeAngle(leftHip, leftKnee, leftAnkle);
    const rightKneeAngle = kneeAngle(rightHip, rightKnee, rightAnkle);
    const avgKneeAngle =
      leftKneeAngle !== null && rightKneeAngle !== null
        ? (leftKneeAngle + rightKneeAngle) / 2
        : leftKneeAngle ?? rightKneeAngle;
    const trunkLean = trunkAngle(shoulderMid, hipMid);
    this.currentTrunkLeanDeg = trunkLean;

    if (avgKneeAngle === null) return;

    let instantaneousPhase: 'SEATED' | 'STANDING' | 'TRANSITION' = 'TRANSITION';
    if (avgKneeAngle <= T.seatedKneeAngleMax) instantaneousPhase = 'SEATED';
    else if (avgKneeAngle >= T.standingKneeAngleMin) instantaneousPhase = 'STANDING';

    if (this.phase === 'SEATED_START') {
      if (instantaneousPhase === 'SEATED') {
        this.phase = 'SEATED';
      }
      return;
    }

    if (this.phase === 'SEATED') {
      if (instantaneousPhase !== 'SEATED') {
        this.confirmTransition('RISING', frame.timestampMs, () => {
          this.currentRep = {
            index: this.reps.length,
            risingStartMs: frame.timestampMs,
            standingConfirmedMs: null,
            loweringStartMs: null,
            seatedConfirmedMs: null,
            incompleteStand: false,
            interrupted: false,
            maxTrunkLeanDeg: trunkLean,
            kneeAngleDiffDeg: leftRightDifference(leftKneeAngle, rightKneeAngle),
          };
          this.pushEvent('rising-start', frame.timestampMs);
        });
      }
      return;
    }

    if (this.phase === 'RISING') {
      if (this.currentRep) this.currentRep.maxTrunkLeanDeg = Math.max(this.currentRep.maxTrunkLeanDeg, trunkLean);
      if (instantaneousPhase === 'STANDING') {
        this.confirmTransition('STANDING', frame.timestampMs, () => {
          if (this.currentRep) this.currentRep.standingConfirmedMs = frame.timestampMs;
          this.pushEvent('standing-confirmed', frame.timestampMs);
        });
      }
      return;
    }

    if (this.phase === 'STANDING') {
      if (instantaneousPhase !== 'STANDING') {
        this.confirmTransition('LOWERING', frame.timestampMs, () => {
          if (this.currentRep) this.currentRep.loweringStartMs = frame.timestampMs;
          this.pushEvent('lowering-start', frame.timestampMs);
        });
      }
      return;
    }

    if (this.phase === 'LOWERING') {
      if (this.currentRep) this.currentRep.maxTrunkLeanDeg = Math.max(this.currentRep.maxTrunkLeanDeg, trunkLean);
      if (instantaneousPhase === 'SEATED') {
        this.confirmTransition('SEATED', frame.timestampMs, () => {
          if (this.currentRep) {
            this.currentRep.seatedConfirmedMs = frame.timestampMs;
            this.currentRep.incompleteStand = this.currentRep.standingConfirmedMs === null;
            this.reps.push(this.currentRep);
            this.pushEvent('rep-complete', frame.timestampMs, `Repetition ${this.reps.length}`);
            this.currentRep = null;
          }
          if (this.reps.length >= this.requiredReps) {
            this.endTimeMs = frame.timestampMs;
            this.phase = 'COMPLETE';
            this.pushEvent('assessment-complete', frame.timestampMs);
          }
        });
      }
      return;
    }
  }

  private confirmTransition(next: SitToStandPhase, timestampMs: number, onConfirm: () => void): void {
    if (this.candidatePhase !== next) {
      this.candidatePhase = next;
      this.candidateSinceMs = timestampMs;
      this.candidateFrameCount = 1;
      return;
    }
    this.candidateFrameCount += 1;
    const elapsed = timestampMs - this.candidateSinceMs;
    if (this.candidateFrameCount >= T.minStateFramesForConfirmation && elapsed >= T.minPhaseDurationMs) {
      this.phase = next;
      this.candidatePhase = null;
      onConfirm();
    }
  }

  stop(reason: 'user' | 'safety' = 'user'): void {
    this.stopped = true;
    this.phase = 'STOPPED';
    this.pushEvent('stopped', this.lastGoodFrameMs ?? Date.now(), reason);
  }

  markRepIncorrect(repIndex: number): void {
    const rep = this.reps[repIndex];
    if (rep) rep.interrupted = true;
  }

  getSnapshot(): SitToStandSnapshot {
    const elapsedMs =
      this.startTimeMs !== null ? (this.lastGoodFrameMs ?? this.startTimeMs) - this.startTimeMs : 0;
    return {
      phase: this.phase,
      repCount: this.reps.length,
      elapsedMs,
      currentTrunkLeanDeg: this.currentTrunkLeanDeg,
    };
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

  getReps(): SitToStandRep[] {
    return this.reps;
  }

  /** Computes final metrics and neutral movement observations from the completed rep set. */
  computeMetrics(): { metrics: Record<string, Metric<number | string>>; observations: MovementObservation[] } {
    const metrics: Record<string, Metric<number | string>> = {};
    const observations: MovementObservation[] = [];
    const trackedFraction = this.trackedFrames > 0 ? 1 - this.interpolatedFrames / this.trackedFrames : 0;

    if (this.startTimeMs !== null && this.endTimeMs !== null) {
      metrics.totalTimeSeconds = goodMetric((this.endTimeMs - this.startTimeMs) / 1000, 'seconds');
    } else {
      metrics.totalTimeSeconds = unavailableMetric('seconds', 'Assessment did not complete.');
    }

    const repDurations: number[] = [];
    const risingDurations: number[] = [];
    const loweringDurations: number[] = [];
    let maxLean = 0;
    let leanSum = 0;
    let leanCount = 0;
    let incompleteCount = 0;
    const kneeDiffs: number[] = [];

    this.reps.forEach((rep, i) => {
      if (rep.seatedConfirmedMs !== null) {
        repDurations.push(rep.seatedConfirmedMs - rep.risingStartMs);
      }
      if (rep.standingConfirmedMs !== null) {
        risingDurations.push(rep.standingConfirmedMs - rep.risingStartMs);
      }
      if (rep.loweringStartMs !== null && rep.seatedConfirmedMs !== null) {
        loweringDurations.push(rep.seatedConfirmedMs - rep.loweringStartMs);
      }
      maxLean = Math.max(maxLean, rep.maxTrunkLeanDeg);
      leanSum += rep.maxTrunkLeanDeg;
      leanCount += 1;
      if (rep.incompleteStand) incompleteCount += 1;
      if (rep.kneeAngleDiffDeg !== null) kneeDiffs.push(Math.abs(rep.kneeAngleDiffDeg));

      metrics[`rep${i + 1}DurationSeconds`] =
        rep.seatedConfirmedMs !== null
          ? goodMetric((rep.seatedConfirmedMs - rep.risingStartMs) / 1000, 'seconds')
          : unavailableMetric('seconds', 'Repetition did not complete a full seated return.');
    });

    metrics.averageRepDurationSeconds =
      repDurations.length > 0
        ? goodMetric(repDurations.reduce((a, b) => a + b, 0) / repDurations.length / 1000, 'seconds')
        : unavailableMetric('seconds', 'No completed repetitions.');

    const cv = temporalConsistency(repDurations);
    metrics.repDurationVariation =
      cv !== null ? limitedMetric(cv, 'coefficient of variation', 'Estimated from a small number of repetitions.') : unavailableMetric('coefficient of variation', 'Not enough repetitions.');

    metrics.averageRisingTimeSeconds =
      risingDurations.length > 0
        ? goodMetric(risingDurations.reduce((a, b) => a + b, 0) / risingDurations.length / 1000, 'seconds')
        : unavailableMetric('seconds', 'Rising phase not clearly detected.');

    metrics.averageLoweringTimeSeconds =
      loweringDurations.length > 0
        ? goodMetric(loweringDurations.reduce((a, b) => a + b, 0) / loweringDurations.length / 1000, 'seconds')
        : unavailableMetric('seconds', 'Lowering phase not clearly detected.');

    metrics.maxForwardTrunkLeanDeg = leanCount > 0 ? goodMetric(maxLean, 'degrees') : unavailableMetric('degrees', 'Trunk angle unavailable.');
    metrics.averageForwardTrunkLeanDeg =
      leanCount > 0 ? goodMetric(leanSum / leanCount, 'degrees') : unavailableMetric('degrees', 'Trunk angle unavailable.');

    metrics.leftRightKneeAngleDiffDeg =
      kneeDiffs.length > 0
        ? goodMetric(kneeDiffs.reduce((a, b) => a + b, 0) / kneeDiffs.length, 'degrees')
        : unavailableMetric('degrees', 'One or both knees not reliably tracked.');

    metrics.incompleteStandingEvents = goodMetric(incompleteCount, 'count');
    metrics.trackingCompletenessFraction = goodMetric(Math.round(trackedFraction * 100) / 100, 'fraction');
    metrics.armsUsed = goodMetric(this.options.armsUsed ? 'yes' : 'no', 'boolean');

    if (risingDurations.length > 0 && repDurations.length > 0) {
      const avgRise = risingDurations.reduce((a, b) => a + b, 0) / risingDurations.length;
      if (avgRise > 1600) {
        observations.push({ id: 'slow-rise', text: 'Slower rising phase observed across repetitions.', evidenceMetricIds: ['averageRisingTimeSeconds'] });
      }
    }
    if (cv !== null && cv > 0.3) {
      observations.push({ id: 'inconsistent-timing', text: 'Inconsistent repetition timing observed.', evidenceMetricIds: ['repDurationVariation'] });
    }
    if (leanCount > 0 && maxLean > 30) {
      observations.push({ id: 'trunk-lean', text: 'Increased forward trunk movement observed during repetitions.', evidenceMetricIds: ['maxForwardTrunkLeanDeg'] });
    }
    if (incompleteCount > 0) {
      observations.push({ id: 'incomplete-stand', text: 'Incomplete upright position detected in one or more repetitions.', evidenceMetricIds: ['incompleteStandingEvents'] });
    }
    if (kneeDiffs.length > 0 && kneeDiffs.reduce((a, b) => a + b, 0) / kneeDiffs.length > 12) {
      observations.push({ id: 'left-right-diff', text: 'Left-right movement difference observed between knees during repetitions.', evidenceMetricIds: ['leftRightKneeAngleDiffDeg'] });
    }
    if (trackedFraction < 0.85) {
      observations.push({ id: 'tracking-quality', text: 'Tracking quality was insufficient for some metrics during this assessment.', evidenceMetricIds: ['trackingCompletenessFraction'] });
    }

    return { metrics, observations };
  }
}
