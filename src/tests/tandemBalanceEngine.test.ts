import { describe, expect, it } from 'vitest';
import { TandemBalanceEngine } from '@/assessments/tandem-balance/engine';
import { standingPose } from '@/tests/fixtures/syntheticLandmarks';
import type { NormalizedLandmarkSet } from '@/types/landmarks';
import { PoseLandmarkIndex } from '@/types/landmarks';

const FRAME_DT_SETTLE_MS = 33;

function feed(engine: TandemBalanceEngine, landmarks: NormalizedLandmarkSet, t: number): void {
  engine.processFrame({ landmarks, timestampMs: t, interpolated: false, gapTooLongForEvents: false });
}

describe('TandemBalanceEngine', () => {
  it('auto-starts the hold once the pose has settled, and completes at the target duration', () => {
    const engine = new TandemBalanceEngine({ stanceVariation: 'semi-tandem' }, 10);
    const stance = standingPose();
    let t = 0;

    for (let i = 0; i < 25; i++) {
      feed(engine, stance, t);
      t += FRAME_DT_SETTLE_MS;
    }
    expect(['HOLD_STARTED', 'HOLDING']).toContain(engine.getSnapshot().phase);

    for (let i = 0; i < 25; i++) {
      feed(engine, stance, t);
      t += 500;
    }

    expect(engine.isComplete()).toBe(true);
    const { metrics } = engine.computeMetrics();
    expect(metrics.totalUnsupportedHoldSeconds.value).toBeGreaterThanOrEqual(10);
    expect(metrics.stanceVariation.value).toBe('semi-tandem');
  });

  it('ends the hold early when support is reported', () => {
    const engine = new TandemBalanceEngine({ stanceVariation: 'tandem' }, 10);
    const stance = standingPose();
    let t = 0;
    for (let i = 0; i < 25; i++) {
      feed(engine, stance, t);
      t += FRAME_DT_SETTLE_MS;
    }
    engine.reportSupportTaken(t);
    expect(engine.isComplete()).toBe(true);
    const { metrics, observations } = engine.computeMetrics();
    expect(metrics.earlySupportTaken.value).toBe('yes');
    expect(observations.some((o) => o.id === 'support-taken')).toBe(true);
  });

  it('detects a foot repositioning event during the hold', () => {
    const engine = new TandemBalanceEngine({ stanceVariation: 'tandem' }, 10);
    const stance = standingPose();
    let t = 0;
    for (let i = 0; i < 25; i++) {
      feed(engine, stance, t);
      t += FRAME_DT_SETTLE_MS;
    }
    const movedFoot: NormalizedLandmarkSet = stance.map((lm, i) =>
      i === PoseLandmarkIndex.RIGHT_FOOT_INDEX ? { ...lm, x: lm.x + 0.2 } : lm
    );
    feed(engine, movedFoot, t);
    expect(engine.isComplete()).toBe(true);
    const { metrics } = engine.computeMetrics();
    expect(metrics.footRepositioned.value).toBe('yes');
  });

  it('supports a manual start fallback when automatic settling is not used', () => {
    const engine = new TandemBalanceEngine({ stanceVariation: 'feet-together' }, 5);
    engine.manualStartHold(0);
    expect(engine.getSnapshot().phase).toBe('HOLD_STARTED');
  });
});
