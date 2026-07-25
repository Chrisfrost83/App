import { describe, expect, it } from 'vitest';
import { sessionToJson, sessionToSummaryCsv } from '@/lib/recording/exportSession';
import type { MovementSession } from '@/types/session';

function makeSession(): MovementSession {
  return {
    session: {
      sessionId: 'test-session',
      createdAt: new Date().toISOString(),
      appVersion: '0.1.0-prototype',
      modelConfigurationVersion: 'test-model',
      userAgent: 'test-agent',
    },
    safety: { areaClear: true, chairStable: true, cameraSecure: true, understandsPrototype: true, confirmedAt: new Date().toISOString() },
    safetyQuestionnaire: null,
    results: {
      'sit-to-stand': {
        assessmentType: 'sit-to-stand',
        startedAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        status: 'complete',
        captureQuality: 'good',
        qualityNotes: [],
        observations: [],
        events: [],
        metrics: {
          totalTimeSeconds: { value: 12.3, unit: 'seconds', quality: 'good' },
          note: { value: null, unit: 'seconds', quality: 'unavailable', reason: 'a "quoted" reason, with a comma' },
        },
        frames: [],
        manuallyCorrected: false,
      },
    },
    findings: [],
    themes: [],
    recommendations: [],
    recommendationOutcome: null,
    practitionerDecisions: [],
    agreementRecords: [],
    reviewerApproved: false,
  };
}

describe('sessionToJson', () => {
  it('serialises the session as valid, round-trippable JSON', () => {
    const session = makeSession();
    const json = sessionToJson(session);
    const parsed = JSON.parse(json);
    expect(parsed.session.sessionId).toBe('test-session');
    expect(parsed.results['sit-to-stand'].metrics.totalTimeSeconds.value).toBe(12.3);
  });
});

describe('sessionToSummaryCsv', () => {
  it('produces a header row and one row per metric', () => {
    const csv = sessionToSummaryCsv(makeSession());
    const rows = csv.split('\n');
    expect(rows[0]).toBe('assessment,metric,value,unit,quality,reason');
    expect(rows.length).toBe(3);
    expect(rows[1]).toContain('sit-to-stand,totalTimeSeconds,12.3,seconds,good');
  });

  it('escapes values containing commas and quotes', () => {
    const csv = sessionToSummaryCsv(makeSession());
    expect(csv).toContain('"a ""quoted"" reason, with a comma"');
  });
});
