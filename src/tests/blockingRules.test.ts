import { describe, expect, it } from 'vitest';
import { evaluateBlocking, type BlockingContext } from '@/lib/recommendation-engine/blockingRules';
import { buildResult } from '@/tests/fixtures/assessmentResultFixtures';
import { buildFinding } from '@/tests/fixtures/findingFixtures';
import { deriveMovementThemes } from '@/lib/recommendation-engine/themes';

function baseContext(overrides: Partial<BlockingContext> = {}): BlockingContext {
  return {
    results: { 'sit-to-stand': buildResult('sit-to-stand', { averageRisingTimeSeconds: 0.9 }) },
    themes: deriveMovementThemes([buildFinding({ confidence: 'high' })]),
    safetyAnswers: {
      hasUnsafePain: false,
      advisedAgainstUnsupervisedExercise: false,
      hasRecentDizzinessOrFalls: false,
      needsSupervisionForSafety: false,
      answeredAt: new Date().toISOString(),
    },
    conflicts: [],
    ...overrides,
  };
}

describe('evaluateBlocking', () => {
  it('does not block a clean session with valid results, high confidence, no safety concerns and no conflicts', () => {
    const decision = evaluateBlocking(baseContext());
    expect(decision.blocked).toBe(false);
    expect(decision.reasons).toEqual([]);
  });

  it('blocks with poor-validity when an attempted assessment has insufficient capture quality', () => {
    const decision = evaluateBlocking(
      baseContext({
        results: { 'sit-to-stand': buildResult('sit-to-stand', {}, { captureQuality: 'insufficient_data' }) },
      })
    );
    expect(decision.blocked).toBe(true);
    expect(decision.reasons).toContain('poor-validity');
  });

  it('blocks with poor-validity when an attempted assessment has repeat_recommended capture quality', () => {
    const decision = evaluateBlocking(
      baseContext({
        results: { 'sit-to-stand': buildResult('sit-to-stand', {}, { captureQuality: 'repeat_recommended' }) },
      })
    );
    expect(decision.reasons).toContain('poor-validity');
  });

  it('blocks with low-confidence when any derived theme has low confidence', () => {
    const decision = evaluateBlocking(
      baseContext({ themes: deriveMovementThemes([buildFinding({ confidence: 'low' })]) })
    );
    expect(decision.blocked).toBe(true);
    expect(decision.reasons).toContain('low-confidence');
  });

  it('blocks with safety-exclusion when the safety questionnaire reports unsafe pain', () => {
    const decision = evaluateBlocking(
      baseContext({
        safetyAnswers: {
          hasUnsafePain: true,
          advisedAgainstUnsupervisedExercise: false,
          hasRecentDizzinessOrFalls: false,
          needsSupervisionForSafety: false,
          answeredAt: new Date().toISOString(),
        },
      })
    );
    expect(decision.reasons).toContain('safety-exclusion');
  });

  it('blocks with safety-exclusion when advised against unsupervised exercise', () => {
    const decision = evaluateBlocking(
      baseContext({
        safetyAnswers: {
          hasUnsafePain: false,
          advisedAgainstUnsupervisedExercise: true,
          hasRecentDizzinessOrFalls: false,
          needsSupervisionForSafety: false,
          answeredAt: new Date().toISOString(),
        },
      })
    );
    expect(decision.reasons).toContain('safety-exclusion');
  });

  it('blocks with safety-exclusion when recent dizziness or falls were reported', () => {
    const decision = evaluateBlocking(
      baseContext({
        safetyAnswers: {
          hasUnsafePain: false,
          advisedAgainstUnsupervisedExercise: false,
          hasRecentDizzinessOrFalls: true,
          needsSupervisionForSafety: false,
          answeredAt: new Date().toISOString(),
        },
      })
    );
    expect(decision.reasons).toContain('safety-exclusion');
  });

  it('blocks with assistance-required when an assessment was stopped', () => {
    const decision = evaluateBlocking(
      baseContext({
        results: { 'sit-to-stand': buildResult('sit-to-stand', {}, { status: 'stopped' }) },
      })
    );
    expect(decision.reasons).toContain('assistance-required');
  });

  it('blocks with conflicting-findings when conflicts are present', () => {
    const decision = evaluateBlocking(
      baseContext({
        conflicts: [{ id: 'CONFLICT-RISING', themeId: 'sit-to-stand-control', findingIds: ['a', 'b'], description: 'x' }],
      })
    );
    expect(decision.reasons).toContain('conflicting-findings');
  });

  it('accumulates every applicable reason when multiple conditions are true at once', () => {
    const decision = evaluateBlocking(
      baseContext({
        results: { 'sit-to-stand': buildResult('sit-to-stand', {}, { captureQuality: 'insufficient_data', status: 'stopped' }) },
        themes: deriveMovementThemes([buildFinding({ confidence: 'low' })]),
        safetyAnswers: {
          hasUnsafePain: true,
          advisedAgainstUnsupervisedExercise: false,
          hasRecentDizzinessOrFalls: false,
          needsSupervisionForSafety: false,
          answeredAt: new Date().toISOString(),
        },
        conflicts: [{ id: 'CONFLICT-RISING', themeId: 'sit-to-stand-control', findingIds: ['a', 'b'], description: 'x' }],
      })
    );
    expect(decision.blocked).toBe(true);
    expect(decision.reasons).toEqual(
      expect.arrayContaining(['poor-validity', 'low-confidence', 'safety-exclusion', 'assistance-required', 'conflicting-findings'])
    );
    expect(decision.reasons.length).toBe(5);
  });

  it('treats a null safety questionnaire as no safety exclusion by itself', () => {
    const decision = evaluateBlocking(baseContext({ safetyAnswers: null }));
    expect(decision.reasons).not.toContain('safety-exclusion');
  });
});
