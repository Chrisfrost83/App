import { Card, CardHeading } from '@/components/shared/Card';
import type { ExerciseRecommendation } from '@/types/exercise';

export function ExerciseCard({ recommendation }: { recommendation: ExerciseRecommendation }) {
  const { exercise, role, reason, supportingObservations } = recommendation;
  return (
    <Card className={role === 'primary' ? 'border-sky-500' : ''}>
      <p className="mb-1 text-sm uppercase tracking-wide text-sky-400">{role === 'primary' ? 'Primary suggestion' : 'Complementary suggestion'}</p>
      <CardHeading>{exercise.name}</CardHeading>
      <p className="text-slate-300">{exercise.purpose}</p>

      <p className="mt-4 text-lg italic text-slate-200">{reason}</p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="font-semibold text-slate-100">Starting position</h3>
          <p className="text-slate-300">{exercise.startingPosition}</p>
        </div>
        <div>
          <h3 className="font-semibold text-slate-100">Equipment</h3>
          <p className="text-slate-300">{exercise.equipment.join(', ') || 'None'}</p>
        </div>
      </div>

      <h3 className="mt-4 font-semibold text-slate-100">Steps</h3>
      <ol className="list-decimal space-y-1 pl-6 text-slate-300">
        {exercise.instructions.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>

      <p className="mt-3 text-slate-300">
        <span className="font-semibold text-slate-100">Suggested amount: </span>
        {exercise.durationOrReps}
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="font-semibold text-slate-100">Easier version</h3>
          <p className="text-slate-300">{exercise.regression}</p>
        </div>
        <div>
          <h3 className="font-semibold text-slate-100">Progression</h3>
          <p className="text-slate-300">{exercise.progression}</p>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-amber-600 bg-amber-950/30 p-3">
        <h3 className="font-semibold text-amber-200">Safety and stop conditions</h3>
        <ul className="list-disc space-y-1 pl-6 text-amber-100">
          {exercise.safetyNotes.map((note, i) => (
            <li key={i}>{note}</li>
          ))}
          <li>Stop immediately if you feel pain, dizziness or instability.</li>
        </ul>
      </div>

      {supportingObservations.length > 0 && (
        <div className="mt-4">
          <h3 className="font-semibold text-slate-100">Based on these observations</h3>
          <ul className="list-disc space-y-1 pl-6 text-slate-400">
            {supportingObservations.map((obs, i) => (
              <li key={i}>{obs}</li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
