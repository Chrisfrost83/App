import { Card, CardHeading } from '@/components/shared/Card';
import type { ExerciseRecommendation } from '@/types/exercise';
import type { PractitionerDecision } from '@/types/practitionerReview';
import { PRACTITIONER_ACTION_LABEL } from '@/types/practitionerReview';
import { getExerciseById } from '@/exercises/library';

const CLINICAL_REVIEW_LABEL = {
  not_yet_reviewed: 'Not yet clinically reviewed',
  reviewed_pending_signoff: 'Reviewed, pending sign-off',
  clinically_reviewed: 'Clinically reviewed',
} as const;

export function ExerciseCard({
  recommendation,
  decision,
}: {
  recommendation: ExerciseRecommendation;
  decision?: PractitionerDecision;
}) {
  const { exercise, role, reason, ruleId, findingIds, supportingFindingLabels } = recommendation;
  const replacedWith = decision?.action === 'replaced' && decision.replacementExerciseId ? getExerciseById(decision.replacementExerciseId) : null;
  const displayedExercise = replacedWith ?? exercise;
  const dosage = decision?.action === 'dosage-modified' && decision.modifiedDosage ? decision.modifiedDosage : displayedExercise.defaultStartingDose;

  return (
    <Card className={role === 'primary' ? 'border-sky-500' : ''}>
      <p className="mb-1 text-sm uppercase tracking-wide text-sky-400">{role === 'primary' ? 'Primary suggestion' : 'Complementary suggestion'}</p>
      <CardHeading>{displayedExercise.name}</CardHeading>
      {replacedWith && <p className="mb-2 text-amber-300">Practitioner replaced the engine&apos;s original suggestion ({exercise.name}).</p>}
      <p className="text-slate-300">{displayedExercise.purpose}</p>

      <p className="mt-4 text-lg italic text-slate-200">{reason}</p>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        <span className="rounded-full border border-slate-600 px-2 py-1 text-slate-300">Rule {ruleId}</span>
        <span className="rounded-full border border-slate-600 px-2 py-1 text-slate-300">
          {CLINICAL_REVIEW_LABEL[displayedExercise.clinicalReviewStatus]}
        </span>
        <span className="rounded-full border border-slate-600 px-2 py-1 text-slate-300">Content v{displayedExercise.contentVersion}</span>
        {decision && (
          <span className="rounded-full border border-emerald-600 bg-emerald-950/40 px-2 py-1 text-emerald-200">
            Practitioner: {PRACTITIONER_ACTION_LABEL[decision.action]}
          </span>
        )}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="font-semibold text-slate-100">Starting position</h3>
          <p className="text-slate-300">{displayedExercise.startingPosition}</p>
        </div>
        <div>
          <h3 className="font-semibold text-slate-100">Support required</h3>
          <p className="text-slate-300">{displayedExercise.supportRequirements.join(', ') || 'None'}</p>
        </div>
      </div>

      <h3 className="mt-4 font-semibold text-slate-100">Steps</h3>
      <ol className="list-decimal space-y-1 pl-6 text-slate-300">
        {displayedExercise.instructions.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>

      <p className="mt-3 text-slate-300">
        <span className="font-semibold text-slate-100">Dosage: </span>
        {dosage}
        {decision?.action === 'dosage-modified' && <span className="text-amber-300"> (modified by practitioner)</span>}
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="font-semibold text-slate-100">Easier version</h3>
          <p className="text-slate-300">{displayedExercise.regression}</p>
        </div>
        <div>
          <h3 className="font-semibold text-slate-100">Progression</h3>
          <p className="text-slate-300">{displayedExercise.progression}</p>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-amber-600 bg-amber-950/30 p-3">
        <h3 className="font-semibold text-amber-200">Contraindications</h3>
        <ul className="list-disc space-y-1 pl-6 text-amber-100">
          {displayedExercise.contraindications.map((note, i) => (
            <li key={i}>{note}</li>
          ))}
        </ul>
        <h3 className="mt-3 font-semibold text-amber-200">Stop conditions</h3>
        <ul className="list-disc space-y-1 pl-6 text-amber-100">
          {displayedExercise.stopConditions.map((note, i) => (
            <li key={i}>{note}</li>
          ))}
        </ul>
      </div>

      {supportingFindingLabels.length > 0 && (
        <div className="mt-4">
          <h3 className="font-semibold text-slate-100">Based on these observable findings</h3>
          <ul className="list-disc space-y-1 pl-6 text-slate-400">
            {supportingFindingLabels.map((label, i) => (
              <li key={i}>{label}</li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-slate-500">Finding ids: {findingIds.join(', ')}</p>
        </div>
      )}
    </Card>
  );
}
