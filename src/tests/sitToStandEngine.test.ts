import { describe, expect, it } from 'vitest';
import { SitToStandEngine } from '@/assessments/sit-to-stand/engine';
import { lerpLandmarks, seatedPose, standingPose } from '@/tests/fixtures/syntheticLandmarks';
import type { NormalizedLandmarkSet } from '@/types/landmarks';

const FRAME_DT_MS = 33;

function runFrames(engine: SitToStandEngine, frames: NormalizedLandmarkSet[], startTimeMs: number): number {
  let t = startTimeMs;
  for (const frame of frames) {
    engine.processFrame({ landmarks: frame, timestampMs: t, interpolated: false, gapTooLongForEvents: false });
    t += FRAME_DT_MS;
  }
  return t;
}

function transitionFrames(from: NormalizedLandmarkSet, to: NormalizedLandmarkSet, steps: number): NormalizedLandmarkSet[] {
  const frames: NormalizedLandmarkSet[] = [];
  for (let i = 1; i <= steps; i++) frames.push(lerpLandmarks(from, to, i / steps));
  return frames;
}

function buildFiveRepSequence(): NormalizedLandmarkSet[] {
  const seated = seatedPose();
  const standing = standingPose();
  const frames: NormalizedLandmarkSet[] = [];
  const holdSeated = Array.from({ length: 12 }, () => seated);
  const holdStanding = Array.from({ length: 12 }, () => standing);

  frames.push(...holdSeated);
  for (let rep = 0; rep < 5; rep++) {
    frames.push(...transitionFrames(seated, standing, 10));
    frames.push(...holdStanding);
    frames.push(...transitionFrames(standing, seated, 10));
    frames.push(...holdSeated);
  }
  return frames;
}

describe('SitToStandEngine', () => {
  it('counts five completed repetitions from a clean synthetic sequence', () => {
    const engine = new SitToStandEngine({ armsUsed: false });
    const frames = buildFiveRepSequence();
    runFrames(engine, frames, 0);

    expect(engine.isComplete()).toBe(true);
    expect(engine.getReps().length).toBe(5);
    const snapshot = engine.getSnapshot();
    expect(snapshot.repCount).toBe(5);
  });

  it('does not count a rep from a single noisy frame', () => {
    const engine = new SitToStandEngine({ armsUsed: false });
    const seated = seatedPose();
    const standing = standingPose();
    let t = 0;
    for (let i = 0; i < 12; i++) {
      engine.processFrame({ landmarks: seated, timestampMs: t, interpolated: false, gapTooLongForEvents: false });
      t += FRAME_DT_MS;
    }
    // A single-frame spike to standing, then straight back to seated - should not register a rising transition.
    engine.processFrame({ landmarks: standing, timestampMs: t, interpolated: false, gapTooLongForEvents: false });
    t += FRAME_DT_MS;
    for (let i = 0; i < 12; i++) {
      engine.processFrame({ landmarks: seated, timestampMs: t, interpolated: false, gapTooLongForEvents: false });
      t += FRAME_DT_MS;
    }
    expect(engine.getReps().length).toBe(0);
  });

  it('computes metrics with quality annotations after completion', () => {
    const engine = new SitToStandEngine({ armsUsed: true });
    runFrames(engine, buildFiveRepSequence(), 0);
    const { metrics, observations } = engine.computeMetrics();
    expect(metrics.totalTimeSeconds.quality).toBe('good');
    expect(metrics.totalTimeSeconds.value).toBeGreaterThan(0);
    expect(metrics.armsUsed.value).toBe('yes');
    expect(Array.isArray(observations)).toBe(true);
  });

  it('marks the assessment invalid after a long tracking gap', () => {
    const engine = new SitToStandEngine({ armsUsed: false });
    const seated = seatedPose();
    engine.processFrame({ landmarks: seated, timestampMs: 0, interpolated: false, gapTooLongForEvents: false });
    engine.processFrame({ landmarks: null, timestampMs: 100, interpolated: false, gapTooLongForEvents: true });
    engine.processFrame({ landmarks: null, timestampMs: 4000, interpolated: false, gapTooLongForEvents: true });
    expect(engine.isInvalid()).toBe(true);
  });

  it('allows a reviewer to mark a repetition as incorrect', () => {
    const engine = new SitToStandEngine({ armsUsed: false });
    runFrames(engine, buildFiveRepSequence(), 0);
    engine.markRepIncorrect(0);
    expect(engine.getReps()[0].interrupted).toBe(true);
  });
});
