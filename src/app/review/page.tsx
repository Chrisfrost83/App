'use client';

import { useState } from 'react';
import { useSession } from '@/hooks/useSession';
import { Card, CardHeading } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { BackLink } from '@/components/shared/BackLink';
import { PractitionerDecisionControls } from '@/components/exercises/PractitionerDecisionControls';
import { ASSESSMENT_LABELS, type AssessmentType } from '@/types/assessment';
import { BLOCK_REASON_LABEL } from '@/types/recommendation';

const ORDER: AssessmentType[] = ['sit-to-stand', 'timed-up-and-go', 'tandem-balance'];

/**
 * Practitioner review mode: inspect the full audit trail (findings, themes,
 * block reasons), decide on each recommendation (approve/replace/modify
 * dosage/reject with a reason), inspect event timestamps and metric
 * provenance, and add notes. Available locally in V1 without a full
 * role-based authentication system (spec section 18).
 */
export default function ReviewPage() {
  const { session, correctResult, recordPractitionerDecision } = useSession();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const outcome = session.recommendationOutcome;

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-screen max-w-4xl flex-col gap-6 px-4 py-10">
      <BackLink href="/results" label="Back to results" />
      <h1 className="text-3xl font-bold">Practitioner review</h1>
      <p className="text-slate-400">
        Inspect the full findings-to-recommendation audit trail, decide on each suggestion, and add notes. Raw video is
        never stored — only derived landmark and event data.
      </p>

      {outcome && (outcome.blocked || outcome.conflicts.length > 0 || outcome.unmatchedThemeIds.length > 0) && (
        <Card className="border-amber-500 bg-amber-950/30">
          <CardHeading>Why automatic recommendations were limited</CardHeading>
          {outcome.blockReasons.length > 0 && (
            <ul className="list-disc space-y-1 pl-6 text-amber-100">
              {outcome.blockReasons.map((r) => (
                <li key={r}>{BLOCK_REASON_LABEL[r]}</li>
              ))}
            </ul>
          )}
          {outcome.conflicts.map((c) => (
            <p key={c.id} className="mt-2 text-amber-100">
              Conflict: {c.description}
            </p>
          ))}
        </Card>
      )}

      {session.findings.length > 0 && (
        <Card>
          <CardHeading>Findings ({session.findings.length})</CardHeading>
          <div className="max-h-64 overflow-auto rounded-lg border border-slate-800">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-slate-900">
                <tr>
                  <th className="p-2">Rule</th>
                  <th className="p-2">Finding</th>
                  <th className="p-2">Confidence</th>
                  <th className="p-2">Severity</th>
                  <th className="p-2">Validity</th>
                </tr>
              </thead>
              <tbody>
                {session.findings.map((f) => (
                  <tr key={f.id} className="border-t border-slate-800">
                    <td className="p-2 font-mono text-xs">{f.ruleId}</td>
                    <td className="p-2">{f.label}</td>
                    <td className="p-2">{f.confidence}</td>
                    <td className="p-2">{f.severity}</td>
                    <td className="p-2">{f.validity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {session.recommendations.length > 0 && (
        <Card>
          <CardHeading>Recommendation decisions</CardHeading>
          {session.recommendations.map((rec) => {
            const existing = session.practitionerDecisions.find((d) => d.recommendationId === rec.id);
            return (
              <div key={rec.id} className="mb-4 border-b border-slate-800 pb-4 last:mb-0 last:border-0 last:pb-0">
                <p className="text-lg font-semibold">
                  {rec.role === 'primary' ? 'Primary: ' : 'Complementary: '}
                  {rec.exercise.name}
                </p>
                <p className="text-slate-400">
                  Rule {rec.ruleId} · findings {rec.findingIds.join(', ') || 'none'}
                </p>
                <PractitionerDecisionControls recommendation={rec} existingDecision={existing} onDecide={recordPractitionerDecision} />
              </div>
            );
          })}
        </Card>
      )}

      {ORDER.map((type) => {
        const result = session.results[type];
        if (!result) return null;
        return (
          <Card key={type}>
            <CardHeading>{ASSESSMENT_LABELS[type]}</CardHeading>
            <p className="text-slate-400">
              {result.manuallyCorrected ? 'Manually corrected' : 'Automatically detected'} · {result.status}
            </p>

            <h3 className="mt-4 font-semibold">Detected events</h3>
            <div className="max-h-48 overflow-auto rounded-lg border border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-slate-900">
                  <tr>
                    <th className="p-2">Time (ms)</th>
                    <th className="p-2">Type</th>
                    <th className="p-2">Source</th>
                    <th className="p-2">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {result.events.map((e) => (
                    <tr key={e.id} className="border-t border-slate-800">
                      <td className="p-2">{e.timestampMs.toFixed(0)}</td>
                      <td className="p-2">{e.type}</td>
                      <td className="p-2">{e.source}</td>
                      <td className="p-2">{e.note ?? ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="mt-4 font-semibold">Metrics ({Object.keys(result.metrics).length})</h3>
            <div className="max-h-48 overflow-auto rounded-lg border border-slate-800">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-slate-900">
                  <tr>
                    <th className="p-2">Metric</th>
                    <th className="p-2">Value</th>
                    <th className="p-2">Quality</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(result.metrics).map(([id, m]) => (
                    <tr key={id} className="border-t border-slate-800">
                      <td className="p-2">{id}</td>
                      <td className="p-2">
                        {m.value ?? '—'} {m.unit}
                      </td>
                      <td className="p-2">{m.quality}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4">
              <label className="mb-1 block font-semibold">Reviewer note</label>
              <textarea
                className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-100"
                rows={2}
                value={notes[type] ?? result.reviewerNotes ?? ''}
                onChange={(e) => setNotes((prev) => ({ ...prev, [type]: e.target.value }))}
              />
              <Button
                size="md"
                variant="secondary"
                className="mt-2"
                onClick={() => correctResult(type, { reviewerNotes: notes[type] ?? '' })}
              >
                Save note
              </Button>
            </div>
          </Card>
        );
      })}
    </main>
  );
}
