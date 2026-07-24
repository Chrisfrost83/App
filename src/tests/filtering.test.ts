import { describe, expect, it } from 'vitest';
import { LandmarkEmaFilter } from '@/lib/filtering/smoothing';
import { GapInterpolator } from '@/lib/filtering/interpolation';
import { isImplausibleJump } from '@/lib/filtering/outlierRejection';
import { averageVisibility, checkRequiredGroups, isLandmarkVisible, personFrameHeightFraction } from '@/lib/filtering/qualityFilter';
import { PoseLandmarkIndex } from '@/types/landmarks';
import { buildLandmarkSet, standingPose, translateLandmarksX } from '@/tests/fixtures/syntheticLandmarks';

describe('LandmarkEmaFilter', () => {
  it('passes through the first frame unchanged', () => {
    const filter = new LandmarkEmaFilter(0.5);
    const frame = buildLandmarkSet({ [PoseLandmarkIndex.NOSE]: { x: 0.5, y: 0.5 } });
    const out = filter.apply(frame);
    expect(out[PoseLandmarkIndex.NOSE].x).toBeCloseTo(0.5);
  });

  it('smooths a sudden jump toward the new value without fully jumping', () => {
    const filter = new LandmarkEmaFilter(0.5);
    filter.apply(buildLandmarkSet({ [PoseLandmarkIndex.NOSE]: { x: 0.0, y: 0.5 } }));
    const smoothed = filter.apply(buildLandmarkSet({ [PoseLandmarkIndex.NOSE]: { x: 1.0, y: 0.5 } }));
    expect(smoothed[PoseLandmarkIndex.NOSE].x).toBeCloseTo(0.5);
  });

  it('resets cleanly', () => {
    const filter = new LandmarkEmaFilter(0.5);
    filter.apply(buildLandmarkSet({ [PoseLandmarkIndex.NOSE]: { x: 0.0, y: 0.5 } }));
    filter.reset();
    const out = filter.apply(buildLandmarkSet({ [PoseLandmarkIndex.NOSE]: { x: 0.9, y: 0.5 } }));
    expect(out[PoseLandmarkIndex.NOSE].x).toBeCloseTo(0.9);
  });
});

describe('GapInterpolator', () => {
  it('holds over the last good frame for a short gap and marks it interpolated', () => {
    const interpolator = new GapInterpolator();
    const good = buildLandmarkSet({ [PoseLandmarkIndex.NOSE]: { x: 0.5, y: 0.5 } });
    expect(interpolator.process(good).interpolated).toBe(false);
    const result = interpolator.process(null);
    expect(result.interpolated).toBe(true);
    expect(result.landmarks).toBe(good);
    expect(result.gapTooLongForEvents).toBe(false);
  });

  it('reports gapTooLongForEvents after the configured gap is exceeded', () => {
    const interpolator = new GapInterpolator();
    interpolator.process(buildLandmarkSet({}));
    for (let i = 0; i < 10; i++) interpolator.process(null);
    const result = interpolator.process(null);
    expect(result.gapTooLongForEvents).toBe(true);
    expect(result.landmarks).toBeNull();
  });
});

describe('outlier rejection', () => {
  it('does not reject small, plausible per-frame movement', () => {
    const a = buildLandmarkSet({ [PoseLandmarkIndex.NOSE]: { x: 0.5, y: 0.5 } });
    const b = buildLandmarkSet({ [PoseLandmarkIndex.NOSE]: { x: 0.51, y: 0.5 } });
    expect(isImplausibleJump(a, b)).toBe(false);
  });

  it('rejects a frame where most landmarks teleport', () => {
    const a = standingPose();
    const b = translateLandmarksX(a, 0.5);
    expect(isImplausibleJump(a, b)).toBe(true);
  });
});

describe('quality filter', () => {
  it('flags a landmark as not visible below the visibility threshold', () => {
    const lm = buildLandmarkSet({ [PoseLandmarkIndex.LEFT_KNEE]: { x: 0.5, y: 0.5, visibility: 0.1 } });
    expect(isLandmarkVisible(lm, PoseLandmarkIndex.LEFT_KNEE)).toBe(false);
  });

  it('confirms required groups are satisfied on a well-tracked standing pose', () => {
    const { allSatisfied } = checkRequiredGroups(standingPose(), ['shoulders', 'hips', 'knees', 'ankles']);
    expect(allSatisfied).toBe(true);
  });

  it('fails required groups when landmarks are null', () => {
    const { allSatisfied } = checkRequiredGroups(null, ['shoulders']);
    expect(allSatisfied).toBe(false);
  });

  it('computes average visibility', () => {
    expect(averageVisibility(standingPose())).toBeGreaterThan(0.9);
    expect(averageVisibility(null)).toBe(0);
  });

  it('computes person frame height fraction', () => {
    const fraction = personFrameHeightFraction(standingPose());
    expect(fraction).not.toBeNull();
    expect(fraction as number).toBeGreaterThan(0.5);
  });
});
