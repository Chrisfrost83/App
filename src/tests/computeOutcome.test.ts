import { describe, expect, it } from 'vitest';
import { computeRecommendationOutcome } from '@/lib/recommendation-engine/computeOutcome';
import { buildResult } from '@/tests/fixtures/assessmentResultFixtures';
import type { SafetyQuestionnaireAnswers } from '@/types/session';

const CLEAR_SAFETY: SafetyQuestionnaireAnswers = {
  hasUnsafePain: false,
  advisedAgainstUnsupervisedExercise: false,
  hasRecentDizzinessOrFalls: false,
  needsSupervisionForSafety: false,
  answeredAt: new Date().toISOString(),
};

describe('computeRecommendationOutcome', () => {
  it('withholds all recommendations and requires practitioner review when capture validity is poor', () => {
    const results = {
      'sit-to-stand': buildResult('sit-to-stand', { averageRisingTimeSeconds: 2.5 }, { captureQuality: 'insufficient_data' }),
    };
    const { outcome } = computeRecommendationOutcome(results, CLEAR_SAFETY);
    expect(outcome.blocked).toBe(true);
    expect(outcome.blockReasons).toContain('poor-validity');
    expect(outcome.recommendations).toEqual([]);
    expect(outcome.practitionerReviewRequired).toBe(true);
  });

  it('produces one recommendation per category when both a strength and a balance finding are present', () => {
    const results = {
      'sit-to-stand': buildResult('sit-to-stand', { averageRisingTimeSeconds: 3.5 }),
      'tandem-balance': buildResult('tandem-balance', { earlySupportTaken: 'yes', totalUnsupportedHoldSeconds: 2 }),
    };
    const { outcome, findings, themes } = computeRecommendationOutcome(results, CLEAR_SAFETY);
    expect(outcome.blocked).toBe(false);
    expect(outcome.recommendations.length).toBe(2);
    const categories = outcome.recommendations.map((r) => r.exercise.category);
    expect(new Set(categories).size).toBe(2);
    expect(findings.length).toBeGreaterThan(0);
    expect(themes.length).toBeGreaterThan(0);
    for (const rec of outcome.recommendations) {
      expect(rec.findingIds.length).toBeGreaterThan(0);
      expect(rec.ruleId).toMatch(/^MATCH-/);
    }
  });

  it('reports a no-mapping block reason with zero recommendations when only the turning theme has findings', () => {
    const results = {
      'timed-up-and-go': buildResult('timed-up-and-go', { turnTimeSeconds: 5 }),
    };
    const { outcome } = computeRecommendationOutcome(results, CLEAR_SAFETY);
    expect(outcome.blocked).toBe(false);
    expect(outcome.recommendations).toEqual([]);
    expect(outcome.blockReasons).toContain('no-mapping');
    expect(outcome.unmatchedThemeIds).toEqual(['turning-confidence-and-control']);
    expect(outcome.practitionerReviewRequired).toBe(true);
  });

  it('blocks with conflicting-findings when sit-to-stand rising time and TUG chair-rise time disagree materially', () => {
    const results = {
      'sit-to-stand': buildResult('sit-to-stand', { averageRisingTimeSeconds: 3.0 }),
      'timed-up-and-go': buildResult('timed-up-and-go', { chairRiseTimeSeconds: 1.0 }),
    };
    const { outcome } = computeRecommendationOutcome(results, CLEAR_SAFETY);
    expect(outcome.blocked).toBe(true);
    expect(outcome.blockReasons).toContain('conflicting-findings');
    expect(outcome.conflicts.length).toBeGreaterThan(0);
    expect(outcome.recommendations).toEqual([]);
  });

  it('returns an unblocked but review-required outcome with no findings when no assessments were attempted', () => {
    const { outcome, findings, themes } = computeRecommendationOutcome({}, CLEAR_SAFETY);
    expect(findings).toEqual([]);
    expect(themes).toEqual([]);
    expect(outcome.blocked).toBe(false);
    expect(outcome.recommendations).toEqual([]);
    // No exercise was recommended (zero themes to match), so review is still required.
    expect(outcome.practitionerReviewRequired).toBe(true);
  });

  it('blocks with safety-exclusion when the safety questionnaire flags unsafe pain, even with clear findings', () => {
    const results = { 'sit-to-stand': buildResult('sit-to-stand', { averageRisingTimeSeconds: 3.5 }) };
    const { outcome } = computeRecommendationOutcome(results, { ...CLEAR_SAFETY, hasUnsafePain: true });
    expect(outcome.blocked).toBe(true);
    expect(outcome.blockReasons).toContain('safety-exclusion');
    expect(outcome.recommendations).toEqual([]);
  });
});
