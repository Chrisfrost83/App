export type TandemBalancePhase =
  | 'SETUP'
  | 'SUPPORTED_POSITIONING'
  | 'READY'
  | 'COUNTDOWN'
  | 'HOLD_STARTED'
  | 'HOLDING'
  | 'SUPPORT_TAKEN'
  | 'FOOT_MOVED'
  | 'COMPLETE'
  | 'INVALID'
  | 'STOPPED';

export type StanceVariation = 'tandem' | 'semi-tandem' | 'feet-together';

export interface TandemBalanceOptions {
  stanceVariation: StanceVariation;
}

export interface TandemBalanceSnapshot {
  phase: TandemBalancePhase;
  holdElapsedSeconds: number;
  settledSeconds: number;
}
