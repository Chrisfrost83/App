'use client';

import { useEffect, useRef, useState } from 'react';
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import { detectPoseForVideoFrame, disposePoseLandmarker, loadPoseLandmarker, type PoseLandmarkerDelegate } from '@/lib/mediapipe/poseLandmarker';
import { LandmarkEmaFilter } from '@/lib/filtering/smoothing';
import { GapInterpolator } from '@/lib/filtering/interpolation';
import { isImplausibleJump } from '@/lib/filtering/outlierRejection';
import { FrameBus, type TrackingFrame } from '@/lib/mediapipe/frameBus';
import { TRACKING_THRESHOLDS } from '@/constants/thresholds';
import { LowPerformanceDetector, RollingAverage, shouldRunInference } from '@/lib/assessment-engine/performanceMonitor';

export type ModelLoadStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface UsePoseTrackingResult {
  frameBus: FrameBus;
  modelStatus: ModelLoadStatus;
  modelError: string | null;
  delegate: PoseLandmarkerDelegate | null;
  /** Pose-processing rate (inferences/sec), capped by PERFORMANCE_THRESHOLDS.targetInferenceFps - not the raw camera capture fps. */
  fps: number;
  /** Rolling-average MediaPipe inference latency in milliseconds. */
  avgInferenceLatencyMs: number;
  /** True once degraded fps/latency has been sustained long enough to be worth warning about. */
  lowPerformance: boolean;
  running: boolean;
}

/**
 * Owns the real MediaPipe Pose Landmarker instance and runs a requestAnimationFrame
 * loop against the given video element. Applies smoothing, gap interpolation and
 * outlier rejection before publishing frames to the FrameBus. Never invents
 * landmark positions when tracking is absent for longer than the configured gap.
 */
export function usePoseTracking(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  active: boolean
): UsePoseTrackingResult {
  const [frameBus] = useState(() => new FrameBus());
  const [modelStatus, setModelStatus] = useState<ModelLoadStatus>('idle');
  const [modelError, setModelError] = useState<string | null>(null);
  const [delegate, setDelegate] = useState<PoseLandmarkerDelegate | null>(null);
  const [fps, setFps] = useState(0);
  const [avgInferenceLatencyMs, setAvgInferenceLatencyMs] = useState(0);
  const [lowPerformance, setLowPerformance] = useState(false);
  const [running, setRunning] = useState(false);

  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const emaFilterRef = useRef(new LandmarkEmaFilter());
  const gapInterpolatorRef = useRef(new GapInterpolator());
  const lastAcceptedRef = useRef<TrackingFrame['landmarks']>(null);
  const lastVideoTimeRef = useRef(-1);
  const lastInferenceTimeRef = useRef(0);
  const frameTimesRef = useRef<number[]>([]);
  const latencyAverageRef = useRef(new RollingAverage());
  const lowPerformanceDetectorRef = useRef(new LowPerformanceDetector());

  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    // Synchronising loading status with an external async resource (the WASM
    // model fetch/init) - this is the standard "fetch on mount" effect
    // pattern from the React docs linked by react-hooks/set-state-in-effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setModelStatus('loading');
    loadPoseLandmarker()
      .then(({ landmarker, delegate: chosenDelegate }) => {
        if (cancelled) {
          landmarker.close();
          return;
        }
        landmarkerRef.current = landmarker;
        setDelegate(chosenDelegate);
        setModelStatus('ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setModelStatus('error');
        setModelError(err instanceof Error ? err.message : 'Failed to load the Pose Landmarker model.');
      });

    return () => {
      cancelled = true;
    };
  }, [active]);

  useEffect(() => {
    if (!active || modelStatus !== 'ready') return;
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;
    if (!video || !landmarker) return;

    setRunning(true);
    emaFilterRef.current.reset();
    gapInterpolatorRef.current.reset();
    lastAcceptedRef.current = null;
    frameTimesRef.current = [];
    lastInferenceTimeRef.current = 0;
    latencyAverageRef.current.reset();
    lowPerformanceDetectorRef.current.reset();

    const loop = () => {
      rafRef.current = requestAnimationFrame(loop);
      if (video.readyState < 2) return;
      if (video.currentTime === lastVideoTimeRef.current) return;

      const now = performance.now();
      // Configurable inference frequency + frame skipping under load: caps how
      // often the (relatively expensive) model actually runs, independent of
      // the display's refresh rate or how fast new video frames arrive.
      if (!shouldRunInference(now, lastInferenceTimeRef.current)) return;
      lastVideoTimeRef.current = video.currentTime;
      lastInferenceTimeRef.current = now;

      const raw = detectPoseForVideoFrame(landmarker, video, now);

      let candidate = raw.landmarks;
      if (candidate && lastAcceptedRef.current && isImplausibleJump(lastAcceptedRef.current, candidate)) {
        candidate = null;
      }

      const gapResult = gapInterpolatorRef.current.process(candidate);
      let landmarks = gapResult.landmarks;
      if (landmarks && !gapResult.interpolated) {
        landmarks = emaFilterRef.current.apply(landmarks);
        lastAcceptedRef.current = landmarks;
      } else if (!landmarks) {
        emaFilterRef.current.reset();
      }

      frameTimesRef.current.push(now);
      frameTimesRef.current = frameTimesRef.current.filter((t) => now - t <= 1000);
      const currentFps = frameTimesRef.current.length;
      setFps((prevFps) => (Math.abs(prevFps - currentFps) >= 1 ? currentFps : prevFps));

      const currentAvgLatency = latencyAverageRef.current.push(raw.inferenceLatencyMs);
      setAvgInferenceLatencyMs((prev) => (Math.abs(prev - currentAvgLatency) >= 1 ? currentAvgLatency : prev));

      const degraded = lowPerformanceDetectorRef.current.observe({ fps: currentFps, avgInferenceLatencyMs: currentAvgLatency });
      setLowPerformance((prev) => (prev === degraded ? prev : degraded));

      frameBus.publish({
        raw: { ...raw, landmarks },
        landmarks,
        interpolated: gapResult.interpolated,
        gapTooLongForEvents: gapResult.gapTooLongForEvents,
        fps: currentFps,
        delegate,
      });
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setRunning(false);
    };
  }, [active, modelStatus, videoRef, delegate, frameBus]);

  useEffect(() => {
    return () => {
      if (!active) disposePoseLandmarker();
    };
  }, [active]);

  return { frameBus, modelStatus, modelError, delegate, fps, avgInferenceLatencyMs, lowPerformance, running };
}

export const MIN_ACCEPTABLE_FPS = TRACKING_THRESHOLDS.minFrameRate;
