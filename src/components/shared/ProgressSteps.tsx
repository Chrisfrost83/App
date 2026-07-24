interface ProgressStepsProps {
  steps: string[];
  currentIndex: number;
}

export function ProgressSteps({ steps, currentIndex }: ProgressStepsProps) {
  return (
    <ol className="flex flex-wrap items-center gap-2 text-sm" aria-label="Progress">
      {steps.map((step, i) => {
        const state = i < currentIndex ? 'done' : i === currentIndex ? 'current' : 'upcoming';
        return (
          <li
            key={step}
            aria-current={state === 'current' ? 'step' : undefined}
            className={`rounded-full border px-3 py-1 ${
              state === 'done'
                ? 'border-emerald-500 bg-emerald-900/40 text-emerald-200'
                : state === 'current'
                  ? 'border-sky-400 bg-sky-900/40 text-sky-100 font-semibold'
                  : 'border-slate-700 text-slate-400'
            }`}
          >
            {step}
          </li>
        );
      })}
    </ol>
  );
}
