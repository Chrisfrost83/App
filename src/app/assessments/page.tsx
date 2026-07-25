'use client';

import Link from 'next/link';
import { useSession } from '@/hooks/useSession';
import { Card } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { BackLink } from '@/components/shared/BackLink';
import { ProgressSteps } from '@/components/shared/ProgressSteps';
import { ASSESSMENT_LABELS, type AssessmentType } from '@/types/assessment';
import { CAPTURE_QUALITY_LABEL } from '@/types/metrics';
import { JOURNEY_STEPS } from '@/constants/journey';

const ASSESSMENT_ROUTES: Record<AssessmentType, string> = {
  'sit-to-stand': '/assessments/sit-to-stand',
  'timed-up-and-go': '/assessments/timed-up-and-go',
  'tandem-balance': '/assessments/tandem-balance',
};

const ORDER: AssessmentType[] = ['sit-to-stand', 'timed-up-and-go', 'tandem-balance'];

export default function AssessmentSelectionPage() {
  const { session } = useSession();
  const completedCount = ORDER.filter((type) => session.results[type]).length;
  const safetyCheckDone = !!session.safetyQuestionnaire;

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-10">
      <ProgressSteps steps={[...JOURNEY_STEPS]} currentIndex={3} />
      <BackLink href="/safety-check" label="Back to safety check" />
      <h1 className="text-3xl font-bold">Choose an assessment</h1>
      <p className="text-lg text-slate-300">
        Complete each of the three assessments in any order. You may repeat any assessment before viewing your combined
        results.
      </p>

      {!safetyCheckDone && (
        <Card className="border-amber-500 bg-amber-950/30">
          <p className="text-lg text-amber-100">
            Please complete the <Link href="/safety-check" className="underline">safety check</Link> before starting an
            assessment.
          </p>
        </Card>
      )}

      <div className="grid gap-4">
        {ORDER.map((type, i) => {
          const result = session.results[type];
          return (
            <Card key={type}>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold">
                    {i + 1}. {ASSESSMENT_LABELS[type]}
                  </h2>
                  {result ? (
                    <p className="mt-1 text-slate-300">
                      Completed · {CAPTURE_QUALITY_LABEL[result.captureQuality]}
                    </p>
                  ) : (
                    <p className="mt-1 text-slate-400">Not yet completed</p>
                  )}
                </div>
                <Link href={ASSESSMENT_ROUTES[type]} aria-disabled={!safetyCheckDone} tabIndex={safetyCheckDone ? undefined : -1}>
                  <Button variant={result ? 'secondary' : 'primary'} size="md" disabled={!safetyCheckDone}>
                    {result ? 'Repeat' : 'Start'}
                  </Button>
                </Link>
              </div>
            </Card>
          );
        })}

        <Card>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">4. Combined Movement Summary</h2>
              <p className="mt-1 text-slate-400">
                {completedCount === 3 ? 'All assessments complete.' : `${completedCount} of 3 assessments completed.`}
              </p>
            </div>
            <Link href="/results">
              <Button size="md" variant={completedCount > 0 ? 'primary' : 'ghost'} disabled={completedCount === 0}>
                View results
              </Button>
            </Link>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold">5. Suggested Exercises</h2>
              <p className="mt-1 text-slate-400">Shown alongside your combined results.</p>
            </div>
            <Link href="/results">
              <Button size="md" variant="ghost" disabled={completedCount === 0}>
                View
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </main>
  );
}
