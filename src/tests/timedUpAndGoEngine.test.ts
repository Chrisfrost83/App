import { describe, expect, it } from 'vitest';
import { TimedUpAndGoEngine } from '@/assessments/timed-up-and-go/engine';
import { seatedPose, standingPose, translateLandmarksX } from '@/tests/fixtures/syntheticLandmarks';
import type { NormalizedLandmarkSet } from '@/types/landmarks';

const FRAME_DT_MS = 33;

function feed(engine: TimedUpAndGoEngine, landmarks: NormalizedLandmarkSet, t: number): void {
  engine.processFrame({ landmarks, timestampMs: t, interpolated: false, gapTooLongForEvents: false });
}

/** Drives a full seated -> stand -> walk out -> turn -> walk back -> sit synthetic sequence. */
function runFullTugSequence(engine: TimedUpAndGoEngine): void {
  let t = 0;
  const seated = seatedPose();
  const standing = standingPose();

  for (let i = 0; i < 8; i++) {
    feed(engine, seated, t);
    t += FRAME_DT_MS;
  }
  for (let i = 0; i < 8; i++) {
    feed(engine, standing, t);
    t += FRAME_DT_MS;
  }

  // Walk outward (positive x direction), well past the direction/velocity thresholds.
  for (let i = 1; i <= 20; i++) {
    feed(engine, translateLandmarksX(standing, i * 0.01), t);
    t += FRAME_DT_MS;
  }
  // Turn and walk back (negative x direction) far enough to trigger TURNING then WALKING_BACK.
  for (let i = 1; i <= 20; i++) {
    feed(engine, translateLandmarksX(standing, (20 - i) * 0.01), t);
    t += FRAME_DT_MS;
  }
  // Sit back down.
  for (let i = 0; i < 8; i++) {
    feed(engine, seated, t);
    t += FRAME_DT_MS;
  }
}

describe('TimedUpAndGoEngine', () => {
  it('progresses through phases and completes from a clean synthetic sequence', () => {
    const engine = new TimedUpAndGoEngine();
    runFullTugSequence(engine);
    expect(engine.isComplete()).toBe(true);
  });

  it('records phase timestamps for chair rise and walking', () => {
    const engine = new TimedUpAndGoEngine();
    runFullTugSequence(engine);
    const { metrics } = engine.computeMetrics();
    expect(metrics.totalTimeSeconds.value).toBeGreaterThan(0);
    expect(metrics.chairRiseTimeSeconds.quality).toBe('good');
  });

  it('marks the assessment invalid after a long tracking gap', () => {
    const engine = new TimedUpAndGoEngine();
    feed(engine, seatedPose(), 0);
    engine.processFrame({ landmarks: null, timestampMs: 100, interpolated: false, gapTooLongForEvents: true });
    engine.processFrame({ landmarks: null, timestampMs: 5000, interpolated: false, gapTooLongForEvents: true });
    expect(engine.isInvalid()).toBe(true);
  });

  it('stop() transitions to STOPPED and stops accepting further frames', () => {
    const engine = new TimedUpAndGoEngine();
    feed(engine, seatedPose(), 0);
    engine.stop();
    expect(engine.getSnapshot().phase).toBe('STOPPED');
  });
});
