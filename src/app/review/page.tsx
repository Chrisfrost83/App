'use client';

import { useState } from 'react';
import { useSession } from '@/hooks/useSession';
import { Card, CardHeading } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { BackLink } from '@/components/shared/BackLink';
import { ASSESSMENT_LABELS, type AssessmentType } from '@/types/assessment';

const ORDER: AssessmentType[] = ['sit-to-stand', 'timed-up-and-go', 'tandem-balance'];

/**
 * Practitioner review mode: inspect event timestamps and metric provenance,
 * add a short note, and mark the session reviewer-approved. Available
 * locally in V1 without a full role-based authentication system (spec
 * section 18).
 */
export default function ReviewPage() {
  const { session, correctResult } = useSession();
  const [notes, setNotes] = useState<Record<string, string>>({});

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-screen max-w-4xl flex-col gap-6 px-4 py-10">
      <BackLink href="/results" label="Back to results" />
      <h1 className="text-3xl font-bold">Practitioner review</h1>
      <p className="text-slate-400">
        Inspect detected events and metric quality, add a note, and mark values as reviewer-approved. Raw video is never
        stored — only derived landmark and event data.
      </p>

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
