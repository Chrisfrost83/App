export type SitToStandPhase =
  | 'SETUP'
  | 'READY'
  | 'COUNTDOWN'
  | 'SEATED_START'
  | 'RISING'
  | 'STANDING'
  | 'LOWERING'
  | 'SEATED'
  | 'COMPLETE'
  | 'INVALID'
  | 'STOPPED';

export interface SitToStandRep {
  index: number;
  risingStartMs: number;
  standingConfirmedMs: number | null;
  loweringStartMs: number | null;
  seatedConfirmedMs: number | null;
  incompleteStand: boolean;
  interrupted: boolean;
  maxTrunkLeanDeg: number;
  kneeAngleDiffDeg: number | null;
}

export interface SitToStandSnapshot {
  phase: SitToStandPhase;
  repCount: number;
  elapsedMs: number;
  currentTrunkLeanDeg: number | null;
}

export interface SitToStandOptions {
  armsUsed: boolean;
}
