import { describe, expect, it } from 'vitest';
import { LowPerformanceDetector, RollingAverage, shouldRunInference } from '@/lib/assessment-engine/performanceMonitor';

describe('shouldRunInference', () => {
  it('declines to run again before the target interval has elapsed', () => {
    expect(shouldRunInference(1010, 1000, 24)).toBe(false);
  });

  it('allows running once the target interval has elapsed', () => {
    const intervalMs = 1000 / 24;
    expect(shouldRunInference(1000 + intervalMs, 1000, 24)).toBe(true);
  });

  it('respects a lower configured target fps by widening the interval', () => {
    expect(shouldRunInference(1030, 1000, 10)).toBe(false);
    expect(shouldRunInference(1100, 1000, 10)).toBe(true);
  });
});

describe('RollingAverage', () => {
  it('averages pushed samples', () => {
    const avg = new RollingAverage(5);
    avg.push(10);
    avg.push(20);
    expect(avg.push(30)).toBeCloseTo(20);
  });

  it('drops the oldest sample once the window is full', () => {
    const avg = new RollingAverage(3);
    avg.push(10);
    avg.push(10);
    avg.push(10);
    expect(avg.push(100)).toBeCloseTo((10 + 10 + 100) / 3);
  });

  it('returns 0 for an empty window', () => {
    expect(new RollingAverage(5).average()).toBe(0);
  });

  it('resets cleanly', () => {
    const avg = new RollingAverage(5);
    avg.push(100);
    avg.reset();
    expect(avg.average()).toBe(0);
  });
});

describe('LowPerformanceDetector', () => {
  it('does not warn on a single degraded reading', () => {
    const detector = new LowPerformanceDetector();
    expect(detector.observe({ fps: 5, avgInferenceLatencyMs: 10 })).toBe(false);
  });

  it('warns once degraded readings are sustained', () => {
    const detector = new LowPerformanceDetector();
    let warned = false;
    for (let i = 0; i < 15; i++) {
      warned = detector.observe({ fps: 5, avgInferenceLatencyMs: 10 });
    }
    expect(warned).toBe(true);
  });

  it('resets the streak once performance recovers', () => {
    const detector = new LowPerformanceDetector();
    for (let i = 0; i < 15; i++) detector.observe({ fps: 5, avgInferenceLatencyMs: 10 });
    expect(detector.observe({ fps: 30, avgInferenceLatencyMs: 10 })).toBe(false);
    // Recovery should have reset the streak, so it takes another sustained run to warn again.
    let warned = false;
    for (let i = 0; i < 5; i++) warned = detector.observe({ fps: 5, avgInferenceLatencyMs: 10 });
    expect(warned).toBe(false);
  });

  it('treats high inference latency alone as degraded', () => {
    const detector = new LowPerformanceDetector();
    let warned = false;
    for (let i = 0; i < 15; i++) {
      warned = detector.observe({ fps: 30, avgInferenceLatencyMs: 200 });
    }
    expect(warned).toBe(true);
  });

  it('ignores a zero fps reading (not yet measured) as neutral, not degraded', () => {
    const detector = new LowPerformanceDetector();
    let warned = false;
    for (let i = 0; i < 15; i++) {
      warned = detector.observe({ fps: 0, avgInferenceLatencyMs: 0 });
    }
    expect(warned).toBe(false);
  });
});
