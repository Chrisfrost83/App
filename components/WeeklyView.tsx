'use client';

import { AppState, DayEntry } from '@/lib/types';
import { getDailyScore, getWeekDates } from '@/lib/store';

interface WeeklyViewProps {
  state: AppState;
}

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function WeeklyView({ state }: WeeklyViewProps) {
  const weekDates = getWeekDates();
  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="bg-[#0f1117] border border-white/8 rounded-2xl p-5">
      <p className="text-white/40 text-xs uppercase tracking-widest mb-4">This Week</p>
      <div className="flex justify-between items-end gap-1">
        {weekDates.map((date, i) => {
          const entry: DayEntry | undefined = state.entries[date];
          const score = entry ? getDailyScore(entry) : 0;
          const isToday = date === todayStr;
          const isPast = date < todayStr;
          const heightMap = ['h-1', 'h-4', 'h-8', 'h-12'];
          const barH = heightMap[score];

          return (
            <div key={date} className="flex-1 flex flex-col items-center gap-2">
              <div className="w-full flex flex-col justify-end" style={{ height: '48px' }}>
                <div
                  className={`
                    w-full rounded-t-md transition-all duration-500
                    ${score === 3 ? 'bg-amber-400' : score === 2 ? 'bg-blue-400' : score === 1 ? 'bg-emerald-400' : 'bg-white/8'}
                    ${barH}
                  `}
                />
              </div>
              <span
                className={`text-xs font-medium ${
                  isToday ? 'text-white' : isPast && score > 0 ? 'text-white/50' : 'text-white/20'
                }`}
              >
                {DAY_LABELS[i]}
              </span>
              {isToday && <div className="w-1 h-1 rounded-full bg-amber-400" />}
            </div>
          );
        })}
      </div>
      <div className="flex gap-4 mt-4 pt-4 border-t border-white/8">
        {[
          { color: 'bg-amber-400', label: '3 moves' },
          { color: 'bg-blue-400', label: '2 moves' },
          { color: 'bg-emerald-400', label: '1 move' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-sm ${color}`} />
            <span className="text-white/30 text-xs">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
