'use client';

import { useEffect, useRef, useState } from 'react';
import type { FrameBus, TrackingFrame } from '@/lib/mediapipe/frameBus';

interface DrivableEngine {
  processFrame(frame: { landmarks: TrackingFrame['landmarks']; timestampMs: number; interpolated: boolean; gapTooLongForEvents: boolean }): void;
}

const UI_UPDATE_INTERVAL_MS = 100;

/**
 * Generic glue between a framework-agnostic assessment engine and React:
 * feeds every published frame into the engine held in `engineRef` (no React
 * state churn per frame) and returns a throttled snapshot as real React
 * state. Callers never need to read `engineRef.current` during render -
 * engine methods are only invoked from event handlers/effects, which is
 * where imperative refs are safe to read.
 */
export function useEngineDriver<E extends DrivableEngine, S>(
  frameBus: FrameBus,
  engineRef: React.RefObject<E | null>,
  active: boolean,
  getSnapshot: (engine: E) => S
): S | null {
  const [snapshot, setSnapshot] = useState<S | null>(null);
  const lastUiUpdateRef = useRef(0);

  useEffect(() => {
    if (!active) return;
    const unsubscribe = frameBus.subscribe((frame) => {
      const engine = engineRef.current;
      if (!engine) return;

      engine.processFrame({
        landmarks: frame.landmarks,
        timestampMs: frame.raw.timestampMs,
        interpolated: frame.interpolated,
        gapTooLongForEvents: frame.gapTooLongForEvents,
      });

      const now = frame.raw.timestampMs;
      if (now - lastUiUpdateRef.current >= UI_UPDATE_INTERVAL_MS) {
        lastUiUpdateRef.current = now;
        setSnapshot(getSnapshot(engine));
      }
    });
    return unsubscribe;
  }, [frameBus, engineRef, active, getSnapshot]);

  return snapshot;
}
