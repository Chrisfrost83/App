import { PERFORMANCE_THRESHOLDS } from '@/constants/thresholds';

/**
 * Decides whether enough time has passed to run another (relatively
 * expensive) inference call, independent of the display's refresh rate.
 * This is what gives us both a "configurable inference frequency" and
 * "frame skipping under load" - if inference is still running behind, the
 * next requestAnimationFrame tick simply won't be due yet.
 */
export function shouldRunInference(
  nowMs: number,
  lastInferenceMs: number,
  targetFps: number = PERFORMANCE_THRESHOLDS.targetInferenceFps
): boolean {
  const minIntervalMs = 1000 / targetFps;
  return nowMs - lastInferenceMs >= minIntervalMs;
}

/** Simple fixed-size rolling average, used for smoothing inference-latency and fps readings. */
export class RollingAverage {
  private samples: number[] = [];
  constructor(private readonly windowSize: number = PERFORMANCE_THRESHOLDS.latencyRollingWindow) {}

  push(value: number): number {
    this.samples.push(value);
    if (this.samples.length > this.windowSize) this.samples.shift();
    return this.average();
  }

  average(): number {
    if (this.samples.length === 0) return 0;
    return this.samples.reduce((a, b) => a + b, 0) / this.samples.length;
  }

  reset(): void {
    this.samples = [];
  }
}

export interface PerformanceReading {
  fps: number;
  avgInferenceLatencyMs: number;
}

/**
 * Tracks consecutive degraded readings so a low-performance warning only
 * appears once poor performance is sustained, rather than flickering on a
 * single slow frame.
 */
export class LowPerformanceDetector {
  private degradedStreak = 0;

  observe(reading: PerformanceReading): boolean {
    const degraded =
      reading.fps > 0 &&
      (reading.fps < PERFORMANCE_THRESHOLDS.lowFps || reading.avgInferenceLatencyMs > PERFORMANCE_THRESHOLDS.highLatencyMs);

    this.degradedStreak = degraded ? this.degradedStreak + 1 : 0;
    return this.degradedStreak >= PERFORMANCE_THRESHOLDS.degradedReadingsBeforeWarning;
  }

  reset(): void {
    this.degradedStreak = 0;
  }
}
