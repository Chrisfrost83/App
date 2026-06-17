'use client';

import { useState, useEffect, useCallback } from 'react';
import { AppState, DayEntry, Move, MoveCategory, EMPTY_DAY } from '@/lib/types';
import {
  loadState,
  saveState,
  getTodayEntry,
  getDailyScore,
  getWeeklyScore,
  getStreak,
  getToday,
  formatDate,
  exportWeeklyProgress,
} from '@/lib/store';

import DailyCard from './DailyCard';
import LegacyScore from './LegacyScore';
import ReflectionPanel from './ReflectionPanel';
import MorningQuote from './MorningQuote';
import WeeklyView from './WeeklyView';
import ResetDay from './ResetDay';

interface DashboardProps {
  userName: string;
}

export default function Dashboard({ userName }: DashboardProps) {
  const [state, setState] = useState<AppState>(() => loadState());
  const [showReset, setShowReset] = useState(false);
  const [justCompleted, setJustCompleted] = useState<MoveCategory | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const today = getToday();
  const todayEntry: DayEntry = getTodayEntry(state);
  const dailyScore = getDailyScore(todayEntry);
  const weeklyScore = getWeeklyScore(state);
  const streak = getStreak(state);

  const updateTodayEntry = useCallback((updated: DayEntry) => {
    setState((prev) => ({
      ...prev,
      entries: { ...prev.entries, [today]: updated },
    }));
  }, [today]);

  const handleMoveChange = (category: MoveCategory) => (move: Move) => {
    const prev = todayEntry[category];
    if (!prev.completed && move.completed) {
      setJustCompleted(category);
      setTimeout(() => setJustCompleted(null), 2000);
    }
    updateTodayEntry({ ...todayEntry, [category]: move });
  };

  const handleReflectionChange = (field: 'wentWell' | 'needsTightening', value: string) => {
    updateTodayEntry({
      ...todayEntry,
      reflection: { ...todayEntry.reflection, [field]: value },
    });
  };

  const handleReset = () => {
    updateTodayEntry(EMPTY_DAY(today));
    setShowReset(false);
  };

  const greeting = (): string => {
    const h = new Date().getHours();
    const name = userName ? `, ${userName}` : '';
    if (h < 12) return `Good morning${name}`;
    if (h < 17) return `Good afternoon${name}`;
    return `Good evening${name}`;
  };

  const allDone = dailyScore === 3;

  return (
    <div className="min-h-screen bg-[#08090d] text-white">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-[#08090d]/90 backdrop-blur-md border-b border-white/6 px-5 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-white font-bold text-base tracking-tight">Legacy Daily 3™</h1>
          <p className="text-white/30 text-xs mt-0.5 tracking-wide">
            {formatDate(today)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => exportWeeklyProgress(state)}
            className="text-white/25 hover:text-white/50 transition-colors"
            title="Export weekly progress"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          </button>
          <button
            onClick={() => setShowReset(true)}
            className="text-white/25 hover:text-white/50 transition-colors"
            title="Reset day"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 flex flex-col gap-5 pb-16">
        {/* Greeting + completion banner */}
        {allDone ? (
          <div className="bg-gradient-to-r from-amber-500/15 to-amber-600/8 border border-amber-500/25 rounded-2xl px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl">🔥</span>
              <div>
                <p className="text-white font-bold text-base">Full stack. 3/3.</p>
                <p className="text-amber-400/70 text-xs mt-0.5">Momentum Mode active. You led today.</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <h2 className="text-white text-xl font-bold">{greeting()}.</h2>
            <p className="text-white/40 text-sm">What are your three moves today?</p>
          </div>
        )}

        {/* Morning quote */}
        <MorningQuote />

        {/* Daily completion animation */}
        {justCompleted && (
          <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-center animate-fade-in">
            <p className="text-white/70 text-sm font-medium">
              {justCompleted === 'health' && '⚡ Health move locked. Body stronger.'}
              {justCompleted === 'home' && '🏠 Home move locked. Family feels it.'}
              {justCompleted === 'mission' && '🎯 Mission move locked. Purpose advanced.'}
            </p>
          </div>
        )}

        {/* Three move cards */}
        <div className="flex flex-col gap-4">
          {(['health', 'home', 'mission'] as MoveCategory[]).map((cat) => (
            <DailyCard
              key={cat}
              category={cat}
              move={todayEntry[cat]}
              onChange={handleMoveChange(cat)}
            />
          ))}
        </div>

        {/* Legacy Score */}
        <LegacyScore
          dailyScore={dailyScore}
          weeklyScore={weeklyScore}
          streak={streak}
        />

        {/* Weekly view */}
        <WeeklyView state={state} />

        {/* Reflection */}
        <ReflectionPanel
          wentWell={todayEntry.reflection.wentWell}
          needsTightening={todayEntry.reflection.needsTightening}
          onChange={handleReflectionChange}
        />

        {/* Footer tagline */}
        <p className="text-center text-white/15 text-xs tracking-widest uppercase pt-2">
          Build the man. Lead the home. Move the mission.
        </p>
      </main>

      {/* Reset modal */}
      {showReset && (
        <ResetDay onReset={handleReset} onClose={() => setShowReset(false)} />
      )}
    </div>
  );
}
