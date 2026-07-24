import { describe, expect, it } from 'vitest';
import { deriveMovementThemes } from '@/lib/recommendation-engine/themes';
import { matchExercises } from '@/lib/recommendation-engine/matchExercises';
import type { AssessmentResultBase, AssessmentType } from '@/types/assessment';

function makeResult(type: AssessmentType, observationIds: string[], captureQuality: AssessmentResultBase['captureQuality'] = 'good'): AssessmentResultBase {
  return {
    assessmentType: type,
    startedAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
    status: 'complete',
    captureQuality,
    qualityNotes: [],
    observations: observationIds.map((id) => ({ id, text: id, evidenceMetricIds: [] })),
    events: [],
    metrics: {},
    frames: [],
    manuallyCorrected: false,
  };
}

describe('deriveMovementThemes', () => {
  it('groups observations into themes and ranks by evidence weight', () => {
    const themes = deriveMovementThemes({
      'sit-to-stand': makeResult('sit-to-stand', ['slow-rise', 'trunk-lean', 'inconsistent-timing']),
      'tandem-balance': makeResult('tandem-balance', ['foot-moved']),
    });
    expect(themes[0].id).toBe('sit-to-stand-control');
    expect(themes[0].evidence.length).toBe(3);
    expect(themes.some((t) => t.id === 'static-balance-control')).toBe(true);
  });

  it('returns at most three themes', () => {
    const themes = deriveMovementThemes({
      'sit-to-stand': makeResult('sit-to-stand', ['slow-rise']),
      'timed-up-and-go': makeResult('timed-up-and-go', ['step-consistency', 'extended-turn']),
      'tandem-balance': makeResult('tandem-balance', ['foot-moved']),
    });
    expect(themes.length).toBeLessThanOrEqual(3);
  });

  it('ignores observations from insufficient_data assessments', () => {
    const themes = deriveMovementThemes({
      'sit-to-stand': makeResult('sit-to-stand', ['slow-rise'], 'insufficient_data'),
    });
    expect(themes.length).toBe(0);
  });
});

describe('matchExercises', () => {
  it('selects a primary exercise suitable for the top-ranked theme', () => {
    const themes = deriveMovementThemes({
      'sit-to-stand': makeResult('sit-to-stand', ['slow-rise', 'trunk-lean']),
    });
    const recs = matchExercises(themes, { hasUnsafePain: false, neededPhysicalAssistance: false });
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].role).toBe('primary');
    expect(recs[0].exercise.themes).toContain('sit-to-stand-control');
    expect(recs[0].reason).toContain('this exercise may be a useful area to practise');
  });

  it('never selects the same exercise twice across themes', () => {
    const themes = deriveMovementThemes({
      'sit-to-stand': makeResult('sit-to-stand', ['slow-rise']),
      'timed-up-and-go': makeResult('timed-up-and-go', ['prolonged-chair-rise']),
    });
    const recs = matchExercises(themes, { hasUnsafePain: false, neededPhysicalAssistance: false });
    const ids = recs.map((r) => r.exercise.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('excludes exercises when the user reports unsafe pain', () => {
    const themes = deriveMovementThemes({
      'sit-to-stand': makeResult('sit-to-stand', ['slow-rise']),
    });
    const recs = matchExercises(themes, { hasUnsafePain: true, neededPhysicalAssistance: false });
    expect(recs.length).toBe(0);
  });

  it('excludes balance exercises that need supervision when physical assistance was required', () => {
    const themes = deriveMovementThemes({
      'tandem-balance': makeResult('tandem-balance', ['foot-moved']),
    });
    const recs = matchExercises(themes, { hasUnsafePain: false, neededPhysicalAssistance: true });
    const excludedIds = ['tandem-stance-with-support-nearby', 'semi-tandem-hold', 'feet-together-hold-with-support-nearby', 'heel-to-toe-walking-with-support'];
    expect(recs.every((r) => !excludedIds.includes(r.exercise.id))).toBe(true);
  });

  it('returns at most two recommendations', () => {
    const themes = deriveMovementThemes({
      'sit-to-stand': makeResult('sit-to-stand', ['slow-rise']),
      'timed-up-and-go': makeResult('timed-up-and-go', ['step-consistency']),
      'tandem-balance': makeResult('tandem-balance', ['foot-moved']),
    });
    const recs = matchExercises(themes, { hasUnsafePain: false, neededPhysicalAssistance: false });
    expect(recs.length).toBeLessThanOrEqual(2);
  });
});
