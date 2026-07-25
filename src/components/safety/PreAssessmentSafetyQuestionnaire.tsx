'use client';

import { useState } from 'react';
import { Button } from '@/components/shared/Button';
import { Card, CardHeading } from '@/components/shared/Card';
import { EMERGENCY_CONFIG } from '@/constants/emergency';
import type { SafetyQuestionnaireAnswers } from '@/types/session';

const QUESTIONS: { key: keyof Omit<SafetyQuestionnaireAnswers, 'answeredAt'>; text: string }[] = [
  { key: 'hasUnsafePain', text: 'Do you currently have any pain that could make standing or moving unsafe today?' },
  { key: 'advisedAgainstUnsupervisedExercise', text: 'Have you been advised by a healthcare professional not to exercise or move unsupervised?' },
  { key: 'hasRecentDizzinessOrFalls', text: 'Have you had any dizziness, fainting or falls in the last few weeks?' },
  { key: 'needsSupervisionForSafety', text: 'Do you normally need someone else present for standing or balance activities?' },
];

interface PreAssessmentSafetyQuestionnaireProps {
  onSubmit: (answers: Omit<SafetyQuestionnaireAnswers, 'answeredAt'>) => void;
}

/**
 * Gates entry into the assessments. Any concerning answer surfaces a clear
 * escalation pathway (spec: "clear escalation pathway") that must be
 * explicitly acknowledged before continuing - it never silently proceeds.
 */
export function PreAssessmentSafetyQuestionnaire({ onSubmit }: PreAssessmentSafetyQuestionnaireProps) {
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [acknowledged, setAcknowledged] = useState(false);
  const allAnswered = QUESTIONS.every((q) => q.key in answers);
  const hasConcern = QUESTIONS.some((q) => answers[q.key] === true);
  const canContinue = allAnswered && (!hasConcern || acknowledged);

  return (
    <Card>
      <CardHeading>Before you begin: a few safety questions</CardHeading>
      <p className="mb-4 text-slate-300">
        Please answer honestly. This helps decide whether it is appropriate to continue and whether any exercise
        suggestion can be shown automatically afterwards.
      </p>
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

      {hasConcern && (
        <div role="alert" className="mt-6 rounded-xl border-2 border-red-600 bg-red-950/40 p-4">
          <p className="text-lg font-bold text-red-100">Escalation pathway</p>
          <p className="mt-2 text-red-100">
            Based on your answer, it may not be appropriate to continue without support from a qualified healthcare
            professional. Consider stopping here and discussing this with them before attempting any movement
            assessment.
          </p>
          <p className="mt-2 text-red-100">{EMERGENCY_CONFIG.urgentSymptomsMessage}</p>
          <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3 rounded-lg bg-red-950/60 p-3">
            <input
              type="checkbox"
              className="mt-1 h-6 w-6 shrink-0 accent-red-400"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
            />
            <span className="text-red-50">
              I understand this guidance, and I choose to continue at my own discretion, with support nearby if needed.
            </span>
          </label>
        </div>
      )}

      <p className="mt-4 text-sm text-slate-400">{EMERGENCY_CONFIG.nonUrgentAdviceMessage}</p>

      <Button
        className="mt-4"
        disabled={!canContinue}
        onClick={() =>
          onSubmit({
            hasUnsafePain: !!answers.hasUnsafePain,
            advisedAgainstUnsupervisedExercise: !!answers.advisedAgainstUnsupervisedExercise,
            hasRecentDizzinessOrFalls: !!answers.hasRecentDizzinessOrFalls,
            needsSupervisionForSafety: !!answers.needsSupervisionForSafety,
          })
        }
      >
        Continue to assessments
      </Button>
    </Card>
  );
}
