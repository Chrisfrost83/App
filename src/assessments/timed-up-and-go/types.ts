export type TugPhase =
  | 'SETUP'
  | 'READY'
  | 'COUNTDOWN'
  | 'SEATED_START'
  | 'RISING'
  | 'WALKING_OUT'
  | 'TURNING'
  | 'WALKING_BACK'
  | 'APPROACHING_CHAIR'
  | 'LOWERING'
  | 'SEATED_FINISH'
  | 'COMPLETE'
  | 'INVALID'
  | 'STOPPED';

export interface TugPhaseTimestamps {
  seatedStartMs: number | null;
  risingStartMs: number | null;
  standingConfirmedMs: number | null;
  walkingOutStartMs: number | null;
  turnStartMs: number | null;
  turnEndMs: number | null;
  walkingBackStartMs: number | null;
  approachingChairMs: number | null;
  loweringStartMs: number | null;
  seatedFinishMs: number | null;
}

export interface TugSnapshot {
  phase: TugPhase;
  elapsedMs: number;
}
