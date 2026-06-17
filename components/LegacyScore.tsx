'use client';

interface LegacyScoreProps {
  dailyScore: number;
  weeklyScore: number;
  streak: number;
}

export default function LegacyScore({ dailyScore, weeklyScore, streak }: LegacyScoreProps) {
  const dailyPct = (dailyScore / 3) * 100;
  const weeklyPct = (weeklyScore / 21) * 100;

  const getStreakIcon = () => {
    if (streak >= 7) return '🔥🔥🔥';
    if (streak >= 3) return '🔥🔥';
    if (streak >= 1) return '🔥';
    return '◌';
  };

  const getMomentumLabel = () => {
    if (dailyScore === 3) return 'MOMENTUM MODE';
    if (dailyScore === 2) return 'BUILDING';
    if (dailyScore === 1) return 'STARTED';
    return 'DAY AHEAD';
  };

  const getMomentumColor = () => {
    if (dailyScore === 3) return 'text-amber-400';
    if (dailyScore === 2) return 'text-blue-400';
    if (dailyScore === 1) return 'text-emerald-400';
    return 'text-white/30';
  };

  return (
    <div className="bg-[#0f1117] border border-white/8 rounded-2xl p-5 flex flex-col gap-5">
      {/* Top row */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-white/40 text-xs uppercase tracking-widest mb-1">Legacy Score™</p>
          <p className={`text-sm font-bold tracking-widest ${getMomentumColor()}`}>
            {getMomentumLabel()}
          </p>
        </div>
        <div className="flex flex-col items-end gap-0.5">
          <span className="text-3xl font-black text-white leading-none">
            {dailyScore}<span className="text-white/30 text-xl font-medium">/3</span>
          </span>
          <span className="text-white/40 text-xs">today</span>
        </div>
      </div>

      {/* Daily progress bar */}
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-xs text-white/30">
          <span>Daily</span>
          <span>{dailyScore}/3 pts</span>
        </div>
        <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-700"
            style={{ width: `${dailyPct}%` }}
          />
        </div>
      </div>

      {/* Weekly progress bar */}
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-xs text-white/30">
          <span>This Week</span>
          <span>{weeklyScore}/21 pts</span>
        </div>
        <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-blue-400 transition-all duration-700"
            style={{ width: `${weeklyPct}%` }}
          />
        </div>
      </div>

      {/* Streak */}
      <div className="flex items-center justify-between pt-1 border-t border-white/8">
        <div className="flex items-center gap-2">
          <span className="text-lg">{getStreakIcon()}</span>
          <div>
            <p className="text-white font-bold text-base leading-none">{streak} day{streak !== 1 ? 's' : ''}</p>
            <p className="text-white/30 text-xs mt-0.5">current streak</p>
          </div>
        </div>
        {streak >= 3 && (
          <div className="bg-amber-400/10 border border-amber-400/20 rounded-lg px-3 py-1.5">
            <p className="text-amber-400 text-xs font-bold tracking-wide">ON FIRE</p>
          </div>
        )}
      </div>
    </div>
  );
}
