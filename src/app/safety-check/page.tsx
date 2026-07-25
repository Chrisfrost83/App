'use client';

import { useRouter } from 'next/navigation';
import { useSession } from '@/hooks/useSession';
import { PreAssessmentSafetyQuestionnaire } from '@/components/safety/PreAssessmentSafetyQuestionnaire';
import { BackLink } from '@/components/shared/BackLink';
import { ProgressSteps } from '@/components/shared/ProgressSteps';
import { JOURNEY_STEPS } from '@/constants/journey';
import type { SafetyQuestionnaireAnswers } from '@/types/session';

export default function SafetyCheckPage() {
  const router = useRouter();
  const { submitSafetyQuestionnaire } = useSession();

  function handleSubmit(answers: Omit<SafetyQuestionnaireAnswers, 'answeredAt'>) {
    submitSafetyQuestionnaire(answers);
    router.push('/assessments');
  }

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-4 py-10">
      <ProgressSteps steps={[...JOURNEY_STEPS]} currentIndex={2} />
      <BackLink href="/camera-setup" label="Back to camera setup" />
      <h1 className="text-3xl font-bold">Safety check</h1>
      <PreAssessmentSafetyQuestionnaire onSubmit={handleSubmit} />
    </main>
  );
}
