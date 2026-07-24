import { describe, expect, it } from 'vitest';
import { distance2D, midpoint2D, normalizedDistance, verticalDisplacement } from '@/lib/geometry/vectors';
import { jointAngle2D, kneeAngle, leftRightDifference, trunkAngle } from '@/lib/geometry/angles';
import { angularVelocity, findMinima, findPeaks, isDirectionalChange, temporalConsistency, velocity } from '@/lib/geometry/kinematics';
import { anteriorPosteriorSwayRange, medialLateralSwayRange, swayPathLength, swayVelocity } from '@/lib/geometry/sway';

describe('vectors', () => {
  it('computes euclidean distance', () => {
    expect(distance2D({ x: 0, y: 0 }, { x: 3, y: 4 })).toBeCloseTo(5);
  });

  it('computes midpoint', () => {
    expect(midpoint2D({ x: 0, y: 0 }, { x: 2, y: 4 })).toEqual({ x: 1, y: 2 });
  });

  it('normalises distance by a reference length', () => {
    expect(normalizedDistance(10, 5)).toBe(2);
    expect(normalizedDistance(10, 0)).toBeNull();
  });

  it('computes vertical displacement (down = positive y)', () => {
    expect(verticalDisplacement({ x: 0, y: 0.3 }, { x: 0, y: 0.8 })).toBeCloseTo(0.5);
  });
});

describe('angles', () => {
  it('computes a 90-degree joint angle', () => {
    const angle = jointAngle2D({ x: 0, y: -1 }, { x: 0, y: 0 }, { x: 1, y: 0 });
    expect(angle).toBeCloseTo(90);
  });

  it('computes a straight (180-degree) knee angle', () => {
    const angle = kneeAngle({ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 });
    expect(angle).toBeCloseTo(180);
  });

  it('computes a bent (~90-degree) knee angle', () => {
    const angle = kneeAngle({ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 });
    expect(angle).toBeCloseTo(90);
  });

  it('trunk angle is ~0 when perfectly upright', () => {
    const angle = trunkAngle({ x: 0.5, y: 0.2 }, { x: 0.5, y: 0.6 });
    expect(Math.abs(angle)).toBeLessThan(1);
  });

  it('trunk angle increases with forward lean', () => {
    const upright = Math.abs(trunkAngle({ x: 0.5, y: 0.2 }, { x: 0.5, y: 0.6 }));
    const leaning = Math.abs(trunkAngle({ x: 0.6, y: 0.2 }, { x: 0.5, y: 0.6 }));
    expect(leaning).toBeGreaterThan(upright);
  });

  it('computes left-right difference and handles nulls', () => {
    expect(leftRightDifference(100, 90)).toBe(10);
    expect(leftRightDifference(null, 90)).toBeNull();
  });
});

describe('kinematics', () => {
  it('computes velocity from two timed samples', () => {
    expect(velocity({ t: 0, value: 0 }, { t: 1000, value: 10 })).toBeCloseTo(10);
  });

  it('returns null velocity for non-increasing time', () => {
    expect(velocity({ t: 1000, value: 0 }, { t: 1000, value: 10 })).toBeNull();
  });

  it('computes angular velocity', () => {
    expect(angularVelocity(0, 90, 1000)).toBeCloseTo(90);
  });

  it('detects a directional change', () => {
    expect(isDirectionalChange(5, -5)).toBe(true);
    expect(isDirectionalChange(5, 5)).toBe(false);
    expect(isDirectionalChange(0.001, -0.001, 0.01)).toBe(false);
  });

  it('finds peaks in a scalar series', () => {
    expect(findPeaks([0, 1, 3, 1, 0, 2, 5, 2, 0])).toEqual([2, 6]);
  });

  it('finds minima in a scalar series', () => {
    expect(findMinima([5, 1, 5, 0, 5])).toEqual([1, 3]);
  });

  it('computes temporal consistency (coefficient of variation)', () => {
    expect(temporalConsistency([1000, 1000, 1000])).toBeCloseTo(0);
    const cv = temporalConsistency([1000, 1500, 500]);
    expect(cv).toBeGreaterThan(0);
  });

  it('temporal consistency requires at least two samples', () => {
    expect(temporalConsistency([1000])).toBeNull();
  });
});

describe('sway', () => {
  it('computes sway path length across points', () => {
    const path = swayPathLength([
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
    ]);
    expect(path).toBeCloseTo(2);
  });

  it('computes medial-lateral and anterior-posterior sway ranges', () => {
    const points = [
      { x: 0.4, y: 0.5 },
      { x: 0.6, y: 0.55 },
      { x: 0.5, y: 0.45 },
    ];
    expect(medialLateralSwayRange(points)).toBeCloseTo(0.2);
    expect(anteriorPosteriorSwayRange(points)).toBeCloseTo(0.1);
  });

  it('computes sway velocity', () => {
    expect(swayVelocity(2, 1000)).toBeCloseTo(2);
    expect(swayVelocity(2, 0)).toBeNull();
  });
});
