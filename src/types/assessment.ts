import type { CaptureQuality, Metric } from './metrics';
import type { NormalizedLandmarkSet, WorldLandmarkSet } from './landmarks';

export type AssessmentType = 'sit-to-stand' | 'timed-up-and-go' | 'tandem-balance';

export const ASSESSMENT_LABELS: Record<AssessmentType, string> = {
  'sit-to-stand': 'Five-Times Sit-to-Stand',
  'timed-up-and-go': 'Timed Up and Go',
  'tandem-balance': 'Tandem Stance Balance Hold',
};

/** Required landmark groups per assessment, referenced by camera-positioning checks. */
export type RequiredLandmarkGroup = 'shoulders' | 'hips' | 'knees' | 'ankles' | 'heels' | 'feet';

export interface MovementObservation {
  id: string;
  text: string;
  /** The metric id(s) that produced this observation, for traceability. */
  evidenceMetricIds: string[];
}

export interface AssessmentEvent {
  id: string;
  type: string;
  timestampMs: number;
  /** Whether a human reviewer added/edited this event after the fact. */
  source: 'auto' | 'manual';
  note?: string;
}

export interface RecordedFrame {
  timestampMs: number;
  landmarks: NormalizedLandmarkSet | null;
  worldLandmarks: WorldLandmarkSet | null;
  interpolated: boolean;
  state: string;
}

export interface AssessmentResultBase {
  assessmentType: AssessmentType;
  startedAt: string;
  completedAt: string | null;
  status: 'complete' | 'invalid' | 'stopped';
  invalidReason?: string;
  captureQuality: CaptureQuality;
  qualityNotes: string[];
  observations: MovementObservation[];
  events: AssessmentEvent[];
  metrics: Record<string, Metric<number | string>>;
  frames: RecordedFrame[];
  manuallyCorrected: boolean;
  reviewerNotes?: string;
}
