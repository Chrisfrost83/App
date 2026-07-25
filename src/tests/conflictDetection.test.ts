import { describe, expect, it } from 'vitest';
import { detectConflicts } from '@/lib/recommendation-engine/conflictDetection';
import { deriveFindingsForResult } from '@/lib/findings-engine/deriveFindings';
import { buildResult } from '@/tests/fixtures/assessmentResultFixtures';

describe('detectConflicts', () => {
  it('flags a material conflict when STS shows slow rising but TUG chair-rise is clearly fast', () => {
    const sts = buildResult('sit-to-stand', { averageRisingTimeSeconds: 3.0 });
    const tug = buildResult('timed-up-and-go', { chairRiseTimeSeconds: 1.0 });
    const findings = [...deriveFindingsForResult(sts), ...deriveFindingsForResult(tug)];

    const conflicts = detectConflicts(findings, { 'sit-to-stand': sts, 'timed-up-and-go': tug });
    expect(conflicts.length).toBe(1);
    expect(conflicts[0].id).toBe('CONFLICT-RISING');
    expect(conflicts[0].themeId).toBe('sit-to-stand-control');
  });

  it('flags the reverse conflict when TUG chair-rise is slow but STS rising is clearly fast', () => {
    const sts = buildResult('sit-to-stand', { averageRisingTimeSeconds: 0.8 });
    const tug = buildResult('timed-up-and-go', { chairRiseTimeSeconds: 5.0 });
    const findings = [...deriveFindingsForResult(sts), ...deriveFindingsForResult(tug)];

    const conflicts = detectConflicts(findings, { 'sit-to-stand': sts, 'timed-up-and-go': tug });
    expect(conflicts.length).toBe(1);
  });

  it('does not flag a conflict when both assessments agree (both slow)', () => {
    const sts = buildResult('sit-to-stand', { averageRisingTimeSeconds: 3.0 });
    const tug = buildResult('timed-up-and-go', { chairRiseTimeSeconds: 5.0 });
    const findings = [...deriveFindingsForResult(sts), ...deriveFindingsForResult(tug)];

    expect(detectConflicts(findings, { 'sit-to-stand': sts, 'timed-up-and-go': tug })).toEqual([]);
  });

  it('does not flag a conflict when both assessments agree (both fast/unremarkable)', () => {
    const sts = buildResult('sit-to-stand', { averageRisingTimeSeconds: 0.9 });
    const tug = buildResult('timed-up-and-go', { chairRiseTimeSeconds: 1.2 });
    const findings = [...deriveFindingsForResult(sts), ...deriveFindingsForResult(tug)];

    expect(detectConflicts(findings, { 'sit-to-stand': sts, 'timed-up-and-go': tug })).toEqual([]);
  });

  it('does not evaluate a conflict when one of the two assessments was not attempted', () => {
    const sts = buildResult('sit-to-stand', { averageRisingTimeSeconds: 3.0 });
    const findings = deriveFindingsForResult(sts);
    expect(detectConflicts(findings, { 'sit-to-stand': sts })).toEqual([]);
  });

  it('does not evaluate a conflict when one assessment has poor capture validity', () => {
    const sts = buildResult('sit-to-stand', { averageRisingTimeSeconds: 3.0 }, { captureQuality: 'insufficient_data' });
    const tug = buildResult('timed-up-and-go', { chairRiseTimeSeconds: 1.0 });
    const findings = [...deriveFindingsForResult(sts), ...deriveFindingsForResult(tug)];
    expect(detectConflicts(findings, { 'sit-to-stand': sts, 'timed-up-and-go': tug })).toEqual([]);
  });
});
