import { describe, expect, it } from 'vitest';
import { deriveAllFindings, deriveFindingsForResult } from '@/lib/findings-engine/deriveFindings';
import { buildResult, withCaptureQuality } from '@/tests/fixtures/assessmentResultFixtures';

describe('deriveFindingsForResult - sit-to-stand', () => {
  it('produces no findings for unremarkable metrics', () => {
    const result = buildResult('sit-to-stand', {
      averageRisingTimeSeconds: 1.0,
      repDurationVariation: 0.1,
      maxForwardTrunkLeanDeg: 15,
      incompleteStandingEvents: 0,
      leftRightKneeAngleDiffDeg: 3,
    });
    expect(deriveFindingsForResult(result)).toEqual([]);
  });

  it('flags a slow rising phase with escalating severity', () => {
    const mild = deriveFindingsForResult(buildResult('sit-to-stand', { averageRisingTimeSeconds: 1.8 }));
    const marked = deriveFindingsForResult(buildResult('sit-to-stand', { averageRisingTimeSeconds: 3.5 }));
    expect(mild.find((f) => f.ruleId === 'STS-RISE')?.severity).toBe('mild');
    expect(marked.find((f) => f.ruleId === 'STS-RISE')?.severity).toBe('marked');
  });

  it('flags inconsistent repetition timing', () => {
    const findings = deriveFindingsForResult(buildResult('sit-to-stand', { repDurationVariation: 0.45 }));
    const f = findings.find((x) => x.ruleId === 'STS-CONSISTENCY');
    expect(f?.severity).toBe('moderate');
    expect(f?.themeId).toBe('sit-to-stand-control');
  });

  it('flags increased forward trunk lean', () => {
    const findings = deriveFindingsForResult(buildResult('sit-to-stand', { maxForwardTrunkLeanDeg: 45 }));
    expect(findings.find((f) => f.ruleId === 'STS-TRUNK')?.severity).toBe('moderate');
  });

  it('flags incomplete standing events', () => {
    const findings = deriveFindingsForResult(buildResult('sit-to-stand', { incompleteStandingEvents: 3 }));
    expect(findings.find((f) => f.ruleId === 'STS-INCOMPLETE')?.severity).toBe('marked');
  });

  it('flags left-right knee asymmetry using the absolute difference', () => {
    const findings = deriveFindingsForResult(buildResult('sit-to-stand', { leftRightKneeAngleDiffDeg: -20 }));
    expect(findings.find((f) => f.ruleId === 'STS-ASYMMETRY')?.severity).toBe('moderate');
  });

  it('assigns each finding traceable source assessment and supporting measurement ids', () => {
    const findings = deriveFindingsForResult(buildResult('sit-to-stand', { averageRisingTimeSeconds: 2.5 }));
    const f = findings.find((x) => x.ruleId === 'STS-RISE')!;
    expect(f.sourceAssessment).toBe('sit-to-stand');
    expect(f.supportingMeasurementIds).toEqual(['averageRisingTimeSeconds']);
    expect(f.id).toBe('sit-to-stand-STS-RISE');
  });
});

describe('deriveFindingsForResult - timed up and go', () => {
  it('flags a prolonged chair-rise phase mapped to sit-to-stand-control', () => {
    const findings = deriveFindingsForResult(buildResult('timed-up-and-go', { chairRiseTimeSeconds: 5 }));
    const f = findings.find((x) => x.ruleId === 'TUG-CHAIRRISE');
    expect(f?.themeId).toBe('sit-to-stand-control');
    expect(f?.severity).toBe('moderate');
  });

  it('flags reduced step timing consistency', () => {
    const findings = deriveFindingsForResult(buildResult('timed-up-and-go', { stepTimingVariability: 0.35 }));
    expect(findings.find((f) => f.ruleId === 'TUG-STEPCV')?.themeId).toBe('gait-and-walking-consistency');
  });

  it('flags increased lateral body movement', () => {
    const findings = deriveFindingsForResult(buildResult('timed-up-and-go', { lateralBodyCentreMovement: 0.2 }));
    expect(findings.find((f) => f.ruleId === 'TUG-LATERAL')?.severity).toBe('moderate');
  });

  it('flags a slower return pace only when the ratio threshold is exceeded', () => {
    const notSlower = deriveFindingsForResult(
      buildResult('timed-up-and-go', { outboundWalkTimeSeconds: 5, returnWalkTimeSeconds: 5.5 })
    );
    const slower = deriveFindingsForResult(
      buildResult('timed-up-and-go', { outboundWalkTimeSeconds: 5, returnWalkTimeSeconds: 8 })
    );
    expect(notSlower.find((f) => f.ruleId === 'TUG-RETURN')).toBeUndefined();
    expect(slower.find((f) => f.ruleId === 'TUG-RETURN')).toBeDefined();
  });

  it('flags extended turning time under the turning-confidence-and-control theme (no exercise mapping by design)', () => {
    const findings = deriveFindingsForResult(buildResult('timed-up-and-go', { turnTimeSeconds: 5 }));
    expect(findings.find((f) => f.ruleId === 'TUG-TURN')?.themeId).toBe('turning-confidence-and-control');
  });
});

describe('deriveFindingsForResult - tandem balance', () => {
  it('flags early support taken with severity based on fraction of target duration reached', () => {
    const early = deriveFindingsForResult(
      buildResult('tandem-balance', { earlySupportTaken: 'yes', totalUnsupportedHoldSeconds: 2 })
    );
    const late = deriveFindingsForResult(
      buildResult('tandem-balance', { earlySupportTaken: 'yes', totalUnsupportedHoldSeconds: 8 })
    );
    expect(early.find((f) => f.ruleId === 'TANDEM-SUPPORT')?.severity).toBe('marked');
    expect(late.find((f) => f.ruleId === 'TANDEM-SUPPORT')?.severity).toBe('mild');
  });

  it('does not flag support-taken when it did not happen', () => {
    const findings = deriveFindingsForResult(buildResult('tandem-balance', { earlySupportTaken: 'no' }));
    expect(findings.find((f) => f.ruleId === 'TANDEM-SUPPORT')).toBeUndefined();
  });

  it('flags foot repositioning as mild', () => {
    const findings = deriveFindingsForResult(buildResult('tandem-balance', { footRepositioned: 'yes' }));
    expect(findings.find((f) => f.ruleId === 'TANDEM-FOOTMOVED')?.severity).toBe('mild');
  });

  it('flags increased sway range', () => {
    const findings = deriveFindingsForResult(buildResult('tandem-balance', { medialLateralSwayRange: 0.1 }));
    expect(findings.find((f) => f.ruleId === 'TANDEM-SWAY')?.severity).toBe('moderate');
  });
});

describe('validity propagation', () => {
  it('marks findings invalid when capture quality is insufficient_data', () => {
    const result = withCaptureQuality(buildResult('sit-to-stand', { averageRisingTimeSeconds: 3 }), 'insufficient_data');
    const findings = deriveFindingsForResult(result);
    expect(findings.every((f) => f.validity === 'invalid')).toBe(true);
  });

  it('marks findings limited when capture quality is usable_with_limitations', () => {
    const result = withCaptureQuality(buildResult('sit-to-stand', { averageRisingTimeSeconds: 3 }), 'usable_with_limitations');
    const findings = deriveFindingsForResult(result);
    expect(findings.every((f) => f.validity === 'limited')).toBe(true);
  });
});

describe('deriveAllFindings', () => {
  it('aggregates findings across every assessment present in results', () => {
    const findings = deriveAllFindings({
      'sit-to-stand': buildResult('sit-to-stand', { averageRisingTimeSeconds: 2 }),
      'tandem-balance': buildResult('tandem-balance', { footRepositioned: 'yes' }),
    });
    expect(findings.some((f) => f.ruleId === 'STS-RISE')).toBe(true);
    expect(findings.some((f) => f.ruleId === 'TANDEM-FOOTMOVED')).toBe(true);
  });

  it('returns an empty array for an empty results set', () => {
    expect(deriveAllFindings({})).toEqual([]);
  });
});
