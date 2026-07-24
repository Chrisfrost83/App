import { PoseLandmarkIndex, type NormalizedLandmarkSet } from '@/types/landmarks';
import type { AssessmentEvent, MovementObservation } from '@/types/assessment';
import { goodMetric, limitedMetric, unavailableMetric, type Metric } from '@/types/metrics';
import { midpoint2D, trunkAngle, type Point2D } from '@/lib/geometry';
import { anteriorPosteriorSwayRange, medialLateralSwayRange, swayPathLength, swayVelocity } from '@/lib/geometry/sway';
import { TANDEM_BALANCE_THRESHOLDS } from '@/constants/thresholds';
import type { TandemBalanceOptions, TandemBalancePhase, TandemBalanceSnapshot } from './types';

interface FrameInput {
  landmarks: NormalizedLandmarkSet | null;
  timestampMs: number;
  interpolated: boolean;
  gapTooLongForEvents: boolean;
}

const T = TANDEM_BALANCE_THRESHOLDS;

/**
 * Real-time state machine for the Tandem Stance Balance Hold. Since reliably
 * detecting "hand released a support surface" from pose landmarks alone is
 * not robust, this engine auto-starts the hold once shoulder movement has
 * settled below a threshold for a sustained period, and always exposes a
 * manual start/stop fallback for the UI (spec section 11).
 */
export class TandemBalanceEngine {
  private phase: TandemBalancePhase = 'SUPPORTED_POSITIONING';
  private events: AssessmentEvent[] = [];
  private eventCounter = 0;
  private lastGoodFrameMs: number | null = null;
  private invalidReason: string | null = null;

  private settleStreak = 0;
  private settleStartMs: number | null = null;
  private prevShoulderMid: Point2D | null = null;

  private holdStartMs: number | null = null;
  private holdEndMs: number | null = null;
  private baselineFootSeparation: number | null = null;
  private endReason: 'completed' | 'support' | 'foot-moved' | null = null;

  private shoulderTrace: Point2D[] = [];
  private hipTrace: Point2D[] = [];
  private trunkAngles: number[] = [];
  private trackedFrames = 0;
  private interpolatedFrames = 0;

  constructor(private readonly options: TandemBalanceOptions, private readonly targetHoldSeconds: number = T.targetHoldSeconds) {}

  private pushEvent(type: string, timestampMs: number, note?: string) {
    this.events.push({ id: `tandem-${this.eventCounter++}`, type, timestampMs, source: 'auto', note });
  }

  /** UI calls this when automatic support-release detection is unreliable and the user confirms readiness manually. */
  manualStartHold(timestampMs: number): void {
    if (this.phase === 'SUPPORTED_POSITIONING' || this.phase === 'READY') {
      this.beginHold(timestampMs);
    }
  }

  /** UI calls this if the user visibly takes support during the hold. */
  reportSupportTaken(timestampMs: number): void {
    if (this.phase === 'HOLDING' || this.phase === 'HOLD_STARTED') {
      this.endReason = 'support';
      this.holdEndMs = timestampMs;
      this.phase = 'SUPPORT_TAKEN';
      this.pushEvent('support-taken', timestampMs);
      this.finishIfEnded();
    }
  }

  private beginHold(timestampMs: number): void {
    this.holdStartMs = timestampMs;
    this.phase = 'HOLD_STARTED';
    this.pushEvent('hold-started', timestampMs);
  }

  private finishIfEnded(): void {
    if (this.phase === 'SUPPORT_TAKEN' || this.phase === 'FOOT_MOVED') {
      this.phase = 'COMPLETE';
    }
  }

  processFrame(frame: FrameInput): void {
    if (['COMPLETE', 'INVALID', 'STOPPED'].includes(this.phase)) return;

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
    const leftShoulder = lm[PoseLandmarkIndex.LEFT_SHOULDER];
    const rightShoulder = lm[PoseLandmarkIndex.RIGHT_SHOULDER];
    const leftHip = lm[PoseLandmarkIndex.LEFT_HIP];
    const rightHip = lm[PoseLandmarkIndex.RIGHT_HIP];
    const leftFoot = lm[PoseLandmarkIndex.LEFT_FOOT_INDEX];
    const rightFoot = lm[PoseLandmarkIndex.RIGHT_FOOT_INDEX];
    if (!leftShoulder || !rightShoulder || !leftHip || !rightHip || !leftFoot || !rightFoot) return;

    const shoulderMid = midpoint2D(leftShoulder, rightShoulder);
    const hipMid = midpoint2D(leftHip, rightHip);
    const footSeparation = Math.hypot(leftFoot.x - rightFoot.x, leftFoot.y - rightFoot.y);
    const trunkLean = trunkAngle(shoulderMid, hipMid);

    if (this.phase === 'SUPPORTED_POSITIONING' || this.phase === 'READY') {
      if (this.prevShoulderMid) {
        const movement = Math.hypot(shoulderMid.x - this.prevShoulderMid.x, shoulderMid.y - this.prevShoulderMid.y);
        if (movement < T.settleMovementMax) {
          this.settleStreak += 1;
          if (this.settleStartMs === null) this.settleStartMs = frame.timestampMs;
        } else {
          this.settleStreak = 0;
          this.settleStartMs = null;
        }
      }
      this.prevShoulderMid = shoulderMid;

      if (this.settleStreak >= T.settleFrameStreak) {
        this.beginHold(frame.timestampMs);
      }
      return;
    }

    if (this.phase === 'HOLD_STARTED' || this.phase === 'HOLDING') {
      if (this.phase === 'HOLD_STARTED') {
        this.baselineFootSeparation = footSeparation;
        this.phase = 'HOLDING';
      }

      this.shoulderTrace.push(shoulderMid);
      this.hipTrace.push(hipMid);
      this.trunkAngles.push(trunkLean);

      if (this.baselineFootSeparation !== null && Math.abs(footSeparation - this.baselineFootSeparation) > T.footMovementThreshold) {
        this.endReason = 'foot-moved';
        this.holdEndMs = frame.timestampMs;
        this.phase = 'FOOT_MOVED';
        this.pushEvent('foot-moved', frame.timestampMs);
        this.finishIfEnded();
        return;
      }

      if (this.holdStartMs !== null && frame.timestampMs - this.holdStartMs >= this.targetHoldSeconds * 1000) {
        this.endReason = 'completed';
        this.holdEndMs = frame.timestampMs;
        this.phase = 'COMPLETE';
        this.pushEvent('hold-target-reached', frame.timestampMs);
      }
    }
  }

  stop(): void {
    this.phase = 'STOPPED';
    this.pushEvent('stopped', this.lastGoodFrameMs ?? Date.now());
  }

  getSnapshot(): TandemBalanceSnapshot {
    const holdElapsedSeconds = this.holdStartMs !== null ? ((this.holdEndMs ?? this.lastGoodFrameMs ?? this.holdStartMs) - this.holdStartMs) / 1000 : 0;
    const settledSeconds = this.settleStartMs !== null ? ((this.lastGoodFrameMs ?? this.settleStartMs) - this.settleStartMs) / 1000 : 0;
    return { phase: this.phase, holdElapsedSeconds, settledSeconds };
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
    const trackedFraction = this.trackedFrames > 0 ? 1 - this.interpolatedFrames / this.trackedFrames : 0;

    const holdDurationSeconds = this.holdStartMs !== null && this.holdEndMs !== null ? (this.holdEndMs - this.holdStartMs) / 1000 : null;
    metrics.totalUnsupportedHoldSeconds = holdDurationSeconds !== null ? goodMetric(holdDurationSeconds, 'seconds') : unavailableMetric('seconds', 'Hold was not completed.');
    metrics.stanceVariation = goodMetric(this.options.stanceVariation, 'category');
    metrics.earlySupportTaken = goodMetric(this.endReason === 'support' ? 'yes' : 'no', 'boolean');
    metrics.footRepositioned = goodMetric(this.endReason === 'foot-moved' ? 'yes' : 'no', 'boolean');

    if (this.shoulderTrace.length > 2) {
      const shoulderPath = swayPathLength(this.shoulderTrace);
      const hipPath = swayPathLength(this.hipTrace);
      metrics.shoulderMidpointSwayPath = limitedMetric(shoulderPath, 'normalised units', 'Image-space path length, not a calibrated centre-of-pressure measurement.');
      metrics.hipMidpointSwayPath = limitedMetric(hipPath, 'normalised units', 'Image-space path length, not a calibrated centre-of-pressure measurement.');
      metrics.medialLateralSwayRange = limitedMetric(medialLateralSwayRange(this.shoulderTrace), 'normalised units', 'Approximate; camera-angle dependent.');
      metrics.anteriorPosteriorSwayRange = limitedMetric(anteriorPosteriorSwayRange(this.shoulderTrace), 'normalised units', 'Experimental; requires a side-on camera view to be meaningful.');
      const durationMs = holdDurationSeconds !== null ? holdDurationSeconds * 1000 : null;
      const swayVel = durationMs ? swayVelocity(shoulderPath, durationMs) : null;
      metrics.swayVelocity = swayVel !== null ? limitedMetric(swayVel, 'normalised units/s', 'Image-space estimate.') : unavailableMetric('normalised units/s', 'Hold duration unavailable.');

      const meanTrunk = this.trunkAngles.reduce((a, b) => a + b, 0) / this.trunkAngles.length;
      const variance = this.trunkAngles.reduce((a, b) => a + (b - meanTrunk) ** 2, 0) / this.trunkAngles.length;
      metrics.trunkAngleVariationDeg = goodMetric(Math.sqrt(variance), 'degrees');
    } else {
      metrics.shoulderMidpointSwayPath = unavailableMetric('normalised units', 'Hold too short to measure sway.');
      metrics.hipMidpointSwayPath = unavailableMetric('normalised units', 'Hold too short to measure sway.');
    }

    metrics.trackingCompletenessFraction = goodMetric(Math.round(trackedFraction * 100) / 100, 'fraction');

    if (this.endReason === 'completed') {
      observations.push({ id: 'hold-completed', text: `Hold completed for the selected duration using the ${this.options.stanceVariation.replace('-', ' ')} stance.`, evidenceMetricIds: ['totalUnsupportedHoldSeconds'] });
    }
    if (this.endReason === 'support') {
      observations.push({ id: 'support-taken', text: 'Support was taken before the hold reached its target duration.', evidenceMetricIds: ['earlySupportTaken'] });
    }
    if (this.endReason === 'foot-moved') {
      observations.push({ id: 'foot-moved', text: 'A foot repositioning event was observed during the hold.', evidenceMetricIds: ['footRepositioned'] });
    }
    const mlSway = metrics.medialLateralSwayRange?.value as number | null;
    if (mlSway !== null && mlSway !== undefined && mlSway > 0.05) {
      observations.push({ id: 'increased-hip-movement', text: 'Increased hip-centre and upper-body movement observed during the hold.', evidenceMetricIds: ['medialLateralSwayRange'] });
    }
    if (holdDurationSeconds !== null && this.targetHoldSeconds > 0) {
      const secondHalf = this.shoulderTrace.slice(Math.floor(this.shoulderTrace.length / 2));
      if (secondHalf.length > 2 && medialLateralSwayRange(secondHalf) > medialLateralSwayRange(this.shoulderTrace.slice(0, Math.floor(this.shoulderTrace.length / 2))) * 1.3) {
        observations.push({ id: 'increased-late-movement', text: 'Balance movement increased near the end of the hold.', evidenceMetricIds: ['medialLateralSwayRange'] });
      }
    }
    if (trackedFraction < 0.85) {
      observations.push({ id: 'tracking-quality', text: 'Tracking quality was insufficient for some metrics during this assessment.', evidenceMetricIds: ['trackingCompletenessFraction'] });
    }

    return { metrics, observations };
  }
}
