import { describe, expect, it } from 'vitest';
import { scoreCaptureQuality } from '@/lib/assessment-engine/qualityScoring';
import type { QualityFactors } from '@/types/metrics';

function baseFactors(overrides: Partial<QualityFactors> = {}): QualityFactors {
  return {
    frameRate: 30,
    landmarkVisibilityAvg: 0.9,
    missingFramePercentage: 2,
    cameraMovementDetected: false,
    personLeftFrame: false,
    jitterScore: 0.05,
    requiredLandmarksVisible: true,
    keyEventConfidenceAvg: 0.9,
    assessmentCompleted: true,
    manualCorrectionsMade: false,
    ...overrides,
  };
}

describe('scoreCaptureQuality', () => {
  it('returns insufficient_data when the assessment did not complete', () => {
    const { quality } = scoreCaptureQuality(baseFactors({ assessmentCompleted: false }));
    expect(quality).toBe('insufficient_data');
  });

  it('returns good for a clean, completed capture', () => {
    const { quality, notes } = scoreCaptureQuality(baseFactors());
    expect(quality).toBe('good');
    expect(notes.length).toBeGreaterThan(0);
  });

  it('returns repeat_recommended when the person left the frame', () => {
    const { quality } = scoreCaptureQuality(baseFactors({ personLeftFrame: true }));
    expect(quality).toBe('repeat_recommended');
  });

  it('returns repeat_recommended when required landmarks were not visible', () => {
    const { quality } = scoreCaptureQuality(baseFactors({ requiredLandmarksVisible: false }));
    expect(quality).toBe('repeat_recommended');
  });

  it('returns usable_with_limitations for one or two soft issues', () => {
    const { quality } = scoreCaptureQuality(baseFactors({ frameRate: 8 }));
    expect(quality).toBe('usable_with_limitations');
  });

  it('degrades to repeat_recommended with many soft issues', () => {
    const { quality } = scoreCaptureQuality(
      baseFactors({ frameRate: 8, missingFramePercentage: 20, jitterScore: 0.5, keyEventConfidenceAvg: 0.3, cameraMovementDetected: true })
    );
    expect(quality).toBe('repeat_recommended');
  });

  it('never silently reports good when corrections were manually made', () => {
    const { quality } = scoreCaptureQuality(baseFactors({ manualCorrectionsMade: true }));
    expect(quality).not.toBe('good');
  });
});
