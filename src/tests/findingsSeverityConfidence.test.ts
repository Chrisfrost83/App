import { describe, expect, it } from 'vitest';
import { severityAbove, severityBelow } from '@/lib/findings-engine/severity';
import { computeConfidence, validityFromCaptureQuality } from '@/lib/findings-engine/confidenceValidity';
import { goodMetric, limitedMetric, unavailableMetric } from '@/types/metrics';

describe('severityAbove', () => {
  const bands = { mild: 10, moderate: 20, marked: 30 };
  it('returns none below the mild threshold', () => {
    expect(severityAbove(9, bands)).toBe('none');
  });
  it('returns mild at the mild threshold', () => {
    expect(severityAbove(10, bands)).toBe('mild');
  });
  it('returns moderate at the moderate threshold', () => {
    expect(severityAbove(20, bands)).toBe('moderate');
  });
  it('returns marked at and above the marked threshold', () => {
    expect(severityAbove(30, bands)).toBe('marked');
    expect(severityAbove(100, bands)).toBe('marked');
  });
});

describe('severityBelow', () => {
  const bands = { markedBelow: 0.4, moderateBelow: 0.75 };
  it('returns marked well below the moderate band', () => {
    expect(severityBelow(0.1, bands)).toBe('marked');
  });
  it('returns moderate between the bands', () => {
    expect(severityBelow(0.5, bands)).toBe('moderate');
  });
  it('returns mild at or above the moderate band', () => {
    expect(severityBelow(0.9, bands)).toBe('mild');
  });
});

describe('validityFromCaptureQuality', () => {
  it('maps good to valid', () => {
    expect(validityFromCaptureQuality('good')).toBe('valid');
  });
  it('maps usable_with_limitations to limited', () => {
    expect(validityFromCaptureQuality('usable_with_limitations')).toBe('limited');
  });
  it('maps repeat_recommended to invalid', () => {
    expect(validityFromCaptureQuality('repeat_recommended')).toBe('invalid');
  });
  it('maps insufficient_data to invalid', () => {
    expect(validityFromCaptureQuality('insufficient_data')).toBe('invalid');
  });
});

describe('computeConfidence', () => {
  it('returns high when metrics are good and tracking is strong', () => {
    expect(computeConfidence([goodMetric(1, 'u')], 0.95)).toBe('high');
  });
  it('returns low when any supporting metric is unavailable', () => {
    expect(computeConfidence([goodMetric(1, 'u'), unavailableMetric('u', 'n/a')], 0.95)).toBe('low');
  });
  it('returns low when tracking completeness is poor', () => {
    expect(computeConfidence([goodMetric(1, 'u')], 0.4)).toBe('low');
  });
  it('returns moderate when a metric is limited but tracking is decent', () => {
    expect(computeConfidence([limitedMetric(1, 'u', 'reason')], 0.7)).toBe('moderate');
  });
  it('treats missing tracking-completeness data as fully tracked', () => {
    expect(computeConfidence([goodMetric(1, 'u')], null)).toBe('high');
  });
});
