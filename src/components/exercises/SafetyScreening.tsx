'use client';

import { useState } from 'react';
import { Button } from '@/components/shared/Button';
import { Card, CardHeading } from '@/components/shared/Card';
import { EMERGENCY_CONFIG } from '@/constants/emergency';
import type { SafetyScreeningAnswers } from '@/types/session';

const QUESTIONS: { key: keyof Omit<SafetyScreeningAnswers, 'answeredAt'>; text: string }[] = [
  { key: 'hasUnsafePain', text: 'Do you currently have pain that makes these movements unsafe?' },
  { key: 'advisedAgainstUnsupervisedExercise', text: 'Have you been advised not to perform unsupervised standing exercise?' },
  { key: 'experiencedConcerningSymptoms', text: 'Did you experience dizziness, chest pain or unusual breathlessness during the assessment?' },
  { key: 'neededPhysicalAssistance', text: 'Did you need physical assistance to prevent a fall?' },
  { key: 'prefersProfessionalReview', text: 'Would you prefer to review these results with a qualified professional before trying any exercises?' },
];

export function SafetyScreening({ onSubmit }: { onSubmit: (answers: Omit<SafetyScreeningAnswers, 'answeredAt'>) => void }) {
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const allAnswered = QUESTIONS.every((q) => q.key in answers);

  return (
    <Card>
      <CardHeading>Before we suggest anything to practise</CardHeading>
      <p className="mb-4 text-slate-300">Please answer honestly. This helps keep any suggested practice appropriate.</p>
      <ul className="space-y-4">
        {QUESTIONS.map((q) => (
          <li key={q.key}>
            <p className="mb-2 text-lg">{q.text}</p>
            <div className="flex gap-3">
              <Button
                size="md"
                variant={answers[q.key] === true ? 'primary' : 'secondary'}
                onClick={() => setAnswers((prev) => ({ ...prev, [q.key]: true }))}
              >
                Yes
              </Button>
              <Button
                size="md"
                variant={answers[q.key] === false ? 'primary' : 'secondary'}
                onClick={() => setAnswers((prev) => ({ ...prev, [q.key]: false }))}
              >
                No
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-slate-400">{EMERGENCY_CONFIG.urgentSymptomsMessage}</p>
      <Button
        className="mt-4"
        disabled={!allAnswered}
        onClick={() =>
          onSubmit({
            hasUnsafePain: !!answers.hasUnsafePain,
            advisedAgainstUnsupervisedExercise: !!answers.advisedAgainstUnsupervisedExercise,
            experiencedConcerningSymptoms: !!answers.experiencedConcerningSymptoms,
            neededPhysicalAssistance: !!answers.neededPhysicalAssistance,
            prefersProfessionalReview: !!answers.prefersProfessionalReview,
          })
        }
      >
        Continue
      </Button>
    </Card>
  );
}
