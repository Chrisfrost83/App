export type MoveCategory = 'health' | 'home' | 'mission';

export interface Move {
  action: string;
  completed: boolean;
  notes: string;
}

export interface DayEntry {
  date: string; // YYYY-MM-DD
  health: Move;
  home: Move;
  mission: Move;
  reflection: {
    wentWell: string;
    needsTightening: string;
  };
}

export interface AppState {
  entries: Record<string, DayEntry>;
  onboardingComplete: boolean;
  userName: string;
}

export const EMPTY_MOVE: Move = {
  action: '',
  completed: false,
  notes: '',
};

export const EMPTY_DAY = (date: string): DayEntry => ({
  date,
  health: { ...EMPTY_MOVE },
  home: { ...EMPTY_MOVE },
  mission: { ...EMPTY_MOVE },
  reflection: { wentWell: '', needsTightening: '' },
});
