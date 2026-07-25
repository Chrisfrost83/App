'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession } from '@/hooks/useSession';
import { Card, CardHeading } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { ASSESSMENT_LABELS, type AssessmentType } from '@/types/assessment';
import { CAPTURE_QUALITY_LABEL } from '@/types/metrics';
import { BLOCK_REASON_LABEL } from '@/types/recommendation';
import { ExerciseCard } from '@/components/exercises/ExerciseCard';
import { BackLink } from '@/components/shared/BackLink';
import { ProgressSteps } from '@/components/shared/ProgressSteps';
import { JOURNEY_STEPS } from '@/constants/journey';
import { reassessmentGuidance } from '@/constants/reassessment';
import { EMERGENCY_CONFIG } from '@/constants/emergency';
import { sessionToJson, sessionToSummaryCsv, downloadTextFile } from '@/lib/recording/exportSession';

const ORDER: AssessmentType[] = ['sit-to-stand', 'timed-up-and-go', 'tandem-balance'];

export default function ResultsPage() {
  const router = useRouter();
  const { session, recomputeRecommendations, resetSession } = useSession();

  const completed = ORDER.filter((t) => session.results[t]);
  const outcome = session.recommendationOutcome;

  useEffect(() => {
    if (completed.length > 0) recomputeRecommendations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.results, session.safetyQuestionnaire]);

  function handleExportJson() {
    downloadTextFile(`movement-intelligence-session-${session.session.sessionId}.json`, sessionToJson(session), 'application/json');
  }
  function handleExportCsv() {
    downloadTextFile(`movement-intelligence-summary-${session.session.sessionId}.csv`, sessionToSummaryCsv(session), 'text/csv');
  }
  function handleDelete() {
    resetSession();
    router.push('/');
  }

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-10">
      <ProgressSteps steps={[...JOURNEY_STEPS]} currentIndex={4} />
      <BackLink href="/assessments" label="Back to assessments" />
      <h1 className="text-3xl font-bold">Your movement summary</h1>

      <Card>
        <CardHeading>Assessment overview</CardHeading>
        <dl className="grid grid-cols-2 gap-2 text-lg">
          <dt className="text-slate-400">Session started</dt>
          <dd>{new Date(session.session.createdAt).toLocaleString()}</dd>
          <dt className="text-slate-400">Assessments completed</dt>
          <dd>{completed.length} of 3</dd>
          <dt className="text-slate-400">Application version</dt>
          <dd>{session.session.appVersion}</dd>
        </dl>
      </Card>

      {ORDER.map((type) => {
        const result = session.results[type];
        if (!result) return null;
        return (
          <Card key={type}>
            <CardHeading>{ASSESSMENT_LABELS[type]}</CardHeading>
            <p className="text-slate-300">
              Status: {result.status} · {CAPTURE_QUALITY_LABEL[result.captureQuality]}
              {result.manuallyCorrected ? ' · manually corrected' : ''}
            </p>
            {result.qualityNotes.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-6 text-slate-400">
                {result.qualityNotes.map((note, i) => (
                  <li key={i}>{note}</li>
                ))}
              </ul>
            )}
            {result.observations.length > 0 && (
              <ul className="mt-3 list-disc space-y-1 pl-6 text-lg">
                {result.observations.map((o) => (
                  <li key={o.id}>{o.text}</li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}

      {session.findings.length > 0 && (
        <Card>
          <CardHeading>What was observed</CardHeading>
          <p className="mb-3 text-slate-400">
            Each observable finding shows how confident the tracking was and how valid the source assessment was, so
            nothing is presented with more certainty than the data supports.
          </p>
          <ul className="space-y-3">
            {session.findings.map((f) => (
              <li key={f.id} className="rounded-lg border border-slate-800 p-3">
                <p className="text-lg">{f.explanation}</p>
                <p className="mt-1 text-sm text-slate-400">
                  Confidence: {f.confidence} · Severity: {f.severity} · Validity: {f.validity} · Source:{' '}
                  {ASSESSMENT_LABELS[f.sourceAssessment]}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {session.themes.length > 0 && (
        <Card>
          <CardHeading>Combined movement themes</CardHeading>
          <div className="space-y-4">
            {session.themes.map((theme) => (
              <div key={theme.id}>
                <h3 className="text-xl font-semibold">{theme.title}</h3>
                <p className="text-sm text-slate-400">
                  Confidence: {theme.confidence} · Severity: {theme.severity}
                </p>
                <ul className="list-disc space-y-1 pl-6 text-slate-300">
                  {theme.evidence.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Card>
      )}

      {outcome?.blocked && (
        <Card className="border-red-600 bg-red-950/30">
          <CardHeading>No automatic exercise suggestion</CardHeading>
          <p className="text-lg text-red-100">
            Practitioner review is required before any exercise is suggested for this session. Reasons:
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-6 text-red-100">
            {outcome.blockReasons.map((r) => (
              <li key={r}>{BLOCK_REASON_LABEL[r]}</li>
            ))}
          </ul>
          <p className="mt-3 text-red-100">{EMERGENCY_CONFIG.nonUrgentAdviceMessage}</p>
        </Card>
      )}

      {outcome && !outcome.blocked && outcome.recommendations.length > 0 && (
        <>
          <h2 className="text-2xl font-bold">Suggested practice</h2>
          <p className="text-slate-400">
            Suggested exercise, not a prescribed treatment. Practitioner review is required before this is treated as
            a plan. {reassessmentGuidance()}
          </p>
          {outcome.recommendations.map((rec) => (
            <ExerciseCard
              key={rec.exercise.id}
              recommendation={rec}
              decision={session.practitionerDecisions.find((d) => d.recommendationId === rec.id)}
            />
          ))}
          {outcome.unmatchedThemeIds.length > 0 && (
            <Card className="border-amber-500 bg-amber-950/30">
              <p className="text-amber-100">
                No validated exercise mapping exists yet for: {outcome.unmatchedThemeIds.join(', ')}. This is shown for
                practitioner review rather than guessed.
              </p>
            </Card>
          )}
        </>
      )}

      {outcome && !outcome.blocked && outcome.recommendations.length === 0 && (
        <Card>
          <p className="text-slate-300">No specific practice suggestion was generated from this session&apos;s observable findings.</p>
        </Card>
      )}

      <Card className={session.reviewerApproved ? 'border-emerald-600 bg-emerald-950/20' : 'border-slate-600'}>
        <CardHeading>Practitioner approval status</CardHeading>
        <p className="text-slate-300">
          {session.reviewerApproved
            ? `Reviewed - ${session.practitionerDecisions.length} decision(s) recorded.`
            : 'Not yet reviewed by a practitioner.'}
        </p>
        <p className="mt-2 text-slate-400">{reassessmentGuidance()}</p>
      </Card>

      <Card className="border-slate-600">
        <CardHeading>Limitations</CardHeading>
        <ul className="list-disc space-y-1 pl-6 text-slate-300">
          <li>All measurements are camera-derived estimates, not clinical-grade measurements.</li>
          <li>This is an early technical-feasibility research prototype.</li>
          <li>Results have not been clinically validated.</li>
          <li>This does not diagnose weakness, predict falls, or prescribe treatment, and does not replace assessment by a qualified professional.</li>
          <li>The camera may miss or misinterpret some movement.</li>
        </ul>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={handleExportJson}>
          Export JSON
        </Button>
        <Button variant="secondary" onClick={handleExportCsv}>
          Export summary CSV
        </Button>
        <Button variant="danger" onClick={handleDelete}>
          Delete session
        </Button>
      </div>

      <p className="text-slate-500">
        <Link href="/review" className="underline decoration-slate-600 underline-offset-4 hover:text-slate-300">
          Open practitioner review mode
        </Link>
      </p>
    </main>
  );
}
