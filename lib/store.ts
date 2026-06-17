import { AppState, DayEntry, EMPTY_DAY } from './types';

const STORAGE_KEY = 'legacy_daily_3';

export function getToday(): string {
  return new Date().toISOString().split('T')[0];
}

export function getWeekDates(): string[] {
  const today = new Date();
  const day = today.getDay(); // 0 = Sunday
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((day + 6) % 7));

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d.toISOString().split('T')[0];
  });
}

export function loadState(): AppState {
  if (typeof window === 'undefined') {
    return { entries: {}, onboardingComplete: false, userName: '' };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { entries: {}, onboardingComplete: false, userName: '' };
    return JSON.parse(raw) as AppState;
  } catch {
    return { entries: {}, onboardingComplete: false, userName: '' };
  }
}

export function saveState(state: AppState): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function getTodayEntry(state: AppState): DayEntry {
  const today = getToday();
  return state.entries[today] ?? EMPTY_DAY(today);
}

export function getDailyScore(entry: DayEntry): number {
  return (
    (entry.health.completed ? 1 : 0) +
    (entry.home.completed ? 1 : 0) +
    (entry.mission.completed ? 1 : 0)
  );
}

export function getWeeklyScore(state: AppState): number {
  const weekDates = getWeekDates();
  return weekDates.reduce((sum, date) => {
    const entry = state.entries[date];
    return sum + (entry ? getDailyScore(entry) : 0);
  }, 0);
}

export function getStreak(state: AppState): number {
  let streak = 0;
  const today = new Date();

  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const entry = state.entries[dateStr];

    // Skip today if not yet completed at all (don't break streak)
    if (i === 0 && (!entry || getDailyScore(entry) === 0)) continue;

    if (!entry || getDailyScore(entry) === 0) break;
    streak++;
  }

  return streak;
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function exportWeeklyProgress(state: AppState): void {
  const weekDates = getWeekDates();
  const lines: string[] = [
    'LEGACY DAILY 3 — Weekly Progress Report',
    `Week of ${formatDate(weekDates[0])}`,
    `Generated: ${new Date().toLocaleDateString()}`,
    '',
    '─────────────────────────────────────',
    '',
  ];

  weekDates.forEach((date) => {
    const entry = state.entries[date];
    const score = entry ? getDailyScore(entry) : 0;
    const label = formatDate(date);
    lines.push(`${label} — ${score}/3`);
    if (entry) {
      if (entry.health.action)
        lines.push(`  Health: ${entry.health.completed ? '✓' : '○'} ${entry.health.action}`);
      if (entry.home.action)
        lines.push(`  Home:   ${entry.home.completed ? '✓' : '○'} ${entry.home.action}`);
      if (entry.mission.action)
        lines.push(`  Mission:${entry.mission.completed ? '✓' : '○'} ${entry.mission.action}`);
      if (entry.reflection.wentWell)
        lines.push(`  → Well: ${entry.reflection.wentWell}`);
    }
    lines.push('');
  });

  const weeklyScore = getWeeklyScore(state);
  lines.push('─────────────────────────────────────');
  lines.push(`Weekly Legacy Score: ${weeklyScore}/21`);
  lines.push(`Streak: ${getStreak(state)} days`);
  lines.push('');
  lines.push('Build the man. Lead the home. Move the mission.');

  const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `legacy-daily-week-${weekDates[0]}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}
