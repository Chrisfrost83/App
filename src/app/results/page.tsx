'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession } from '@/hooks/useSession';
import { Card, CardHeading } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { ASSESSMENT_LABELS, type AssessmentType } from '@/types/assessment';
import { CAPTURE_QUALITY_LABEL } from '@/types/metrics';
import { SafetyScreening } from '@/components/exercises/SafetyScreening';
import { ExerciseCard } from '@/components/exercises/ExerciseCard';
import { BackLink } from '@/components/shared/BackLink';
import { ProgressSteps } from '@/components/shared/ProgressSteps';
import { JOURNEY_STEPS } from '@/constants/journey';
import { sessionToJson, sessionToSummaryCsv, downloadTextFile } from '@/lib/recording/exportSession';

const ORDER: AssessmentType[] = ['sit-to-stand', 'timed-up-and-go', 'tandem-balance'];

export default function ResultsPage() {
  const router = useRouter();
  const { session, submitSafetyScreening, recomputeRecommendations, resetSession } = useSession();

  const completed = ORDER.filter((t) => session.results[t]);

  function handleScreeningSubmit(answers: Parameters<typeof submitSafetyScreening>[0]) {
    submitSafetyScreening(answers);
    recomputeRecommendations();
  }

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

  const seriousConcern =
    session.safetyScreening &&
    (session.safetyScreening.hasUnsafePain ||
      session.safetyScreening.experiencedConcerningSymptoms ||
      session.safetyScreening.advisedAgainstUnsupervisedExercise);

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-10">
      <ProgressSteps steps={[...JOURNEY_STEPS]} currentIndex={3} />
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

      {session.themes.length > 0 && (
        <Card>
          <CardHeading>Combined movement themes</CardHeading>
          <div className="space-y-4">
            {session.themes.map((theme) => (
              <div key={theme.id}>
                <h3 className="text-xl font-semibold">{theme.title}</h3>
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

      {completed.length > 0 && !session.safetyScreening && <SafetyScreening onSubmit={handleScreeningSubmit} />}

      {session.safetyScreening && seriousConcern && (
        <Card className="border-red-600 bg-red-950/30">
          <CardHeading>Suggested practice not shown</CardHeading>
          <p className="text-lg text-red-100">
            Based on your answers, unsupervised exercise instructions are not being shown. Please discuss this session
            with a qualified healthcare professional before trying any new movement practice.
          </p>
        </Card>
      )}

      {session.safetyScreening && !seriousConcern && session.recommendations.length > 0 && (
        <>
          <h2 className="text-2xl font-bold">Suggested practice</h2>
          {session.recommendations.map((rec) => (
            <ExerciseCard key={rec.exercise.id} recommendation={rec} />
          ))}
        </>
      )}

      {session.safetyScreening && !seriousConcern && session.recommendations.length === 0 && (
        <Card>
          <p className="text-slate-300">No specific practice suggestion was generated from this session&apos;s observations.</p>
        </Card>
      )}

      <Card className="border-slate-600">
        <CardHeading>Limitations</CardHeading>
        <ul className="list-disc space-y-1 pl-6 text-slate-300">
          <li>All measurements are camera-derived estimates, not clinical-grade measurements.</li>
          <li>This is an early technical-feasibility research prototype.</li>
          <li>Results have not been clinically validated.</li>
          <li>This is not a diagnosis and does not replace assessment by a qualified professional.</li>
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
