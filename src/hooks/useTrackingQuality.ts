'use client';

import { useEffect, useRef, useState } from 'react';
import type { FrameBus } from '@/lib/mediapipe/frameBus';
import type { RequiredLandmarkGroup } from '@/types/assessment';
import { derivePositioningGuidance, type PositioningIssue } from '@/lib/assessment-engine/positioningGuidance';
import { checkRequiredGroups } from '@/lib/filtering/qualityFilter';
import { TRACKING_THRESHOLDS } from '@/constants/thresholds';

export interface TrackingQualityState {
  issues: PositioningIssue[];
  personDetected: boolean;
  fps: number;
  /** Seconds the required landmarks have been continuously satisfied. */
  sustainedGoodSeconds: number;
  /** True once sustainedGoodSeconds has met the configured preparation hold period. */
  readyToStart: boolean;
}

const UPDATE_INTERVAL_MS = 200;

export function useTrackingQuality(
  frameBus: FrameBus,
  requiredGroups: readonly RequiredLandmarkGroup[]
): TrackingQualityState {
  const [state, setState] = useState<TrackingQualityState>({
    issues: [],
    personDetected: false,
    fps: 0,
    sustainedGoodSeconds: 0,
    readyToStart: false,
  });

  const goodSinceRef = useRef<number | null>(null);
  const lastUiUpdateRef = useRef(0);

  useEffect(() => {
    const unsubscribe = frameBus.subscribe((frame) => {
      const now = frame.raw.timestampMs;
      const { allSatisfied } = checkRequiredGroups(frame.landmarks, requiredGroups);

      if (allSatisfied && !frame.gapTooLongForEvents) {
        if (goodSinceRef.current === null) goodSinceRef.current = now;
      } else {
        goodSinceRef.current = null;
      }

      if (now - lastUiUpdateRef.current < UPDATE_INTERVAL_MS) return;
      lastUiUpdateRef.current = now;

      const sustainedGoodSeconds = goodSinceRef.current ? (now - goodSinceRef.current) / 1000 : 0;
      const issues = derivePositioningGuidance(frame.landmarks, requiredGroups, frame.fps);

      setState({
        issues,
        personDetected: !!frame.landmarks,
        fps: frame.fps,
        sustainedGoodSeconds,
        readyToStart: sustainedGoodSeconds >= TRACKING_THRESHOLDS.preparationHoldSeconds && issues.length === 0,
      });
    });
    return unsubscribe;
  }, [frameBus, requiredGroups]);

  return state;
}
