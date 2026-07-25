'use client';

import { useState } from 'react';
import { Button } from '@/components/shared/Button';
import { EXERCISE_LIBRARY, getExerciseById } from '@/exercises/library';
import type { ExerciseRecommendation } from '@/types/exercise';
import type { PractitionerAction, PractitionerDecision } from '@/types/practitionerReview';
import { PRACTITIONER_ACTION_LABEL } from '@/types/practitionerReview';

interface PractitionerDecisionControlsProps {
  recommendation: ExerciseRecommendation;
  existingDecision?: PractitionerDecision;
  onDecide: (decision: PractitionerDecision) => void;
}

const ACTIONS: PractitionerAction[] = ['approved', 'replaced', 'dosage-modified', 'rejected'];

/**
 * Practitioner review controls: approve, replace, modify dosage, or reject
 * a recommendation, always with a recorded reason (spec section on
 * practitioner review controls). Submitting records agreement/disagreement
 * with the engine for later validation.
 */
export function PractitionerDecisionControls({ recommendation, existingDecision, onDecide }: PractitionerDecisionControlsProps) {
  const [action, setAction] = useState<PractitionerAction | null>(existingDecision?.action ?? null);
  const [replacementExerciseId, setReplacementExerciseId] = useState(existingDecision?.replacementExerciseId ?? '');
  const [modifiedDosage, setModifiedDosage] = useState(existingDecision?.modifiedDosage ?? recommendation.exercise.defaultStartingDose);
  const [reason, setReason] = useState(existingDecision?.reason ?? '');

  const canSubmit =
    !!action &&
    reason.trim().length > 0 &&
    (action !== 'replaced' || !!replacementExerciseId) &&
    (action !== 'dosage-modified' || modifiedDosage.trim().length > 0);

  function handleSubmit() {
    if (!action || !canSubmit) return;
    onDecide({
      recommendationId: recommendation.id,
      action,
      replacementExerciseId: action === 'replaced' ? replacementExerciseId : undefined,
      modifiedDosage: action === 'dosage-modified' ? modifiedDosage : undefined,
      reason: reason.trim(),
      decidedAt: new Date().toISOString(),
    });
  }

  return (
    <div className="mt-4 rounded-xl border border-slate-700 bg-slate-950/60 p-4">
      <h4 className="font-semibold text-slate-100">Practitioner review</h4>
      {existingDecision && (
        <p className="mt-1 text-slate-300">
          Current status: <span className="font-semibold">{PRACTITIONER_ACTION_LABEL[existingDecision.action]}</span>
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {ACTIONS.map((a) => (
          <Button key={a} size="md" variant={action === a ? 'primary' : 'secondary'} onClick={() => setAction(a)}>
            {PRACTITIONER_ACTION_LABEL[a]}
          </Button>
        ))}
      </div>

      {action === 'replaced' && (
        <div className="mt-3">
          <label className="mb-1 block font-semibold text-slate-200" htmlFor={`replacement-${recommendation.id}`}>
            Replacement exercise
          </label>
          <select
            id={`replacement-${recommendation.id}`}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-100"
            value={replacementExerciseId}
            onChange={(e) => setReplacementExerciseId(e.target.value)}
          >
            <option value="">Select an exercise…</option>
            {EXERCISE_LIBRARY.filter((ex) => ex.id !== recommendation.exercise.id).map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {action === 'dosage-modified' && (
        <div className="mt-3">
          <label className="mb-1 block font-semibold text-slate-200" htmlFor={`dosage-${recommendation.id}`}>
            Modified dosage
          </label>
          <input
            id={`dosage-${recommendation.id}`}
            type="text"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-100"
            value={modifiedDosage}
            onChange={(e) => setModifiedDosage(e.target.value)}
          />
        </div>
      )}

      {action && (
        <div className="mt-3">
          <label className="mb-1 block font-semibold text-slate-200" htmlFor={`reason-${recommendation.id}`}>
            Reason for decision
          </label>
          <textarea
            id={`reason-${recommendation.id}`}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-100"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Required - explain why this decision was made."
          />
        </div>
      )}

      <Button size="md" className="mt-3" disabled={!canSubmit} onClick={handleSubmit}>
        Save decision
      </Button>

      {existingDecision?.action === 'replaced' && existingDecision.replacementExerciseId && (
        <p className="mt-2 text-slate-400">Replaced with: {getExerciseById(existingDecision.replacementExerciseId)?.name}</p>
      )}
    </div>
  );
}
