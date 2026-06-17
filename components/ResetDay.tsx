'use client';

interface ResetDayProps {
  onReset: () => void;
  onClose: () => void;
}

export default function ResetDay({ onReset, onClose }: ResetDayProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm px-4 pb-8">
      <div className="w-full max-w-sm bg-[#0f1117] border border-white/10 rounded-2xl p-6 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h2 className="text-white font-bold text-lg">Reset Day</h2>
          <p className="text-white/50 text-sm leading-relaxed">
            Every man has days that don&apos;t go to plan. Reset, refocus, and move again. Progress isn&apos;t lost — clarity is gained.
          </p>
        </div>

        <div className="bg-white/4 rounded-xl p-4">
          <p className="text-amber-400/80 text-sm font-medium italic">
            &ldquo;The reset is part of the practice. Get back up.&rdquo;
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={onReset}
            className="w-full bg-white/8 border border-white/12 text-white font-semibold py-3.5 rounded-xl hover:bg-white/12 active:scale-[0.98] transition-all"
          >
            Clear today & start fresh
          </button>
          <button
            onClick={onClose}
            className="w-full text-white/40 text-sm py-2 hover:text-white/60 transition-colors"
          >
            Keep going as-is
          </button>
        </div>
      </div>
    </div>
  );
}
