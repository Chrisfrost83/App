'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCamera } from '@/hooks/useCamera';
import { usePoseTracking } from '@/hooks/usePoseTracking';
import { useTrackingQuality } from '@/hooks/useTrackingQuality';
import { useEngineDriver } from '@/hooks/useEngineDriver';
import { useSpeech } from '@/hooks/useSpeech';
import { useSession } from '@/hooks/useSession';
import { CameraView } from '@/components/camera/CameraView';
import { Button } from '@/components/shared/Button';
import { Card, CardHeading } from '@/components/shared/Card';
import { SafetyBanner } from '@/components/shared/SafetyBanner';
import { StopButton } from '@/components/shared/StopButton';
import { BackLink } from '@/components/shared/BackLink';
import { PerformanceWarning } from '@/components/shared/PerformanceWarning';
import { TimedUpAndGoEngine } from '@/assessments/timed-up-and-go/engine';
import { TUG_THRESHOLDS, REQUIRED_LANDMARK_GROUPS } from '@/constants/thresholds';
import { scoreCaptureQuality } from '@/lib/assessment-engine/qualityScoring';
import { QualityCollector } from '@/lib/assessment-engine/qualityCollector';
import type { AssessmentResultBase } from '@/types/assessment';

const REQUIRED_GROUPS = REQUIRED_LANDMARK_GROUPS['timed-up-and-go'];
type Stage = 'setup' | 'countdown' | 'active' | 'finished';

export default function TimedUpAndGoPage() {
  const router = useRouter();
  const { recordResult } = useSession();
  const camera = useCamera();
  const tracking = usePoseTracking(camera.videoRef, camera.status === 'ready');
  const quality = useTrackingQuality(tracking.frameBus, REQUIRED_GROUPS);
  const speech = useSpeech();

  const [stage, setStage] = useState<Stage>('setup');
  const [countdown, setCountdown] = useState<number>(TUG_THRESHOLDS.countdownSeconds);
  const [result, setResult] = useState<AssessmentResultBase | null>(null);

  const engineRef = useRef<TimedUpAndGoEngine | null>(null);
  const collectorRef = useRef<QualityCollector | null>(null);
  const startedAtRef = useRef<string>('');

  useEffect(() => {
    camera.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (stage !== 'countdown') return;
    if (countdown <= 0) {
      engineRef.current = new TimedUpAndGoEngine();
      collectorRef.current = new QualityCollector(REQUIRED_GROUPS);
      startedAtRef.current = new Date().toISOString();
      // Countdown timer reaching zero is the external event that starts the assessment.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStage('active');
      return;
    }
    speech.speak(String(countdown));
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, countdown]);

  useEffect(() => {
    if (stage !== 'active') return;
    const unsubscribe = tracking.frameBus.subscribe((frame) => collectorRef.current?.observe(frame));
    return unsubscribe;
  }, [stage, tracking.frameBus]);

  const getSnapshot = useCallback((engine: TimedUpAndGoEngine) => engine.getSnapshot(), []);
  const snapshot = useEngineDriver(tracking.frameBus, engineRef, stage === 'active', getSnapshot);

  const finalize = useCallback(
    (status: 'complete' | 'invalid' | 'stopped') => {
      const engine = engineRef.current;
      if (!engine) return;
      const { metrics, observations } = engine.computeMetrics();
      const factors = collectorRef.current!.build(status === 'complete', false);
      const { quality: captureQuality, notes } = scoreCaptureQuality(factors);

      const finalResult: AssessmentResultBase = {
        assessmentType: 'timed-up-and-go',
        startedAt: startedAtRef.current,
        completedAt: new Date().toISOString(),
        status,
        invalidReason: engine.getInvalidReason() ?? undefined,
        captureQuality,
        qualityNotes: notes,
        observations,
        events: engine.getEvents(),
        metrics,
        frames: [],
        manuallyCorrected: false,
      };
      setResult(finalResult);
      recordResult(finalResult);
      setStage('finished');
    },
    [recordResult]
  );

  useEffect(() => {
    if (stage !== 'active') return;
    if (snapshot?.phase === 'COMPLETE' || snapshot?.phase === 'INVALID') {
      finalize(snapshot.phase === 'INVALID' ? 'invalid' : 'complete');
    }
  }, [stage, snapshot?.phase, finalize]);

  function handleStop() {
    engineRef.current?.stop();
    finalize('stopped');
  }

  function beginCountdown() {
    setCountdown(TUG_THRESHOLDS.countdownSeconds);
    setStage('countdown');
    speech.speak('Begin sitting back in the chair. When the countdown finishes, stand up, walk at your normal safe pace to the marked line, turn, walk back and sit down.');
  }

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-10 pb-24">
      {stage === 'setup' && <BackLink href="/assessments" label="Back to assessments" />}
      <h1 className="text-3xl font-bold">Timed Up and Go</h1>

      {stage === 'setup' && (
        <>
          <Card>
            <CardHeading>Physical setup</CardHeading>
            <ul className="list-disc space-y-2 pl-6 text-lg text-slate-200">
              <li>Place a stable chair at one end of a clear walkway.</li>
              <li>Measure three metres from the chair and place a visible floor marker at the turnaround line.</li>
              <li>Position the camera so the chair, walkway and turnaround area are all visible — a rear-side or diagonal wide angle works best.</li>
              <li>Secure the camera on a stable surface and remove any trip hazards.</li>
            </ul>
            <p className="mt-3 text-sm text-slate-400">
              This prototype cannot verify that the marked distance is exactly three metres — timings and step estimates
              are camera-derived observations, not a calibrated physical measurement.
            </p>
          </Card>
          <SafetyBanner message="Stop immediately if you feel unsafe, dizzy or unwell." />
          {camera.status === 'ready' && <CameraView camera={camera} tracking={tracking} className="aspect-video w-full" />}

          {tracking.lowPerformance && <PerformanceWarning camera={camera} />}

          {quality.issues.length > 0 && (
            <Card className="border-amber-500 bg-amber-950/30">
              <ul className="list-disc space-y-1 pl-6 text-lg text-amber-100">
                {quality.issues.map((i) => (
                  <li key={i.id}>{i.message}</li>
                ))}
              </ul>
            </Card>
          )}

          <Button onClick={beginCountdown} disabled={!quality.readyToStart}>
            {quality.readyToStart ? 'Begin' : 'Waiting for stable tracking…'}
          </Button>
        </>
      )}

      {stage === 'countdown' && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <p className="text-2xl text-slate-200" role="status" aria-live="polite">
            {speech.caption}
          </p>
          <div className="text-8xl font-bold text-sky-400">{countdown}</div>
        </div>
      )}

      {stage === 'active' && (
        <>
          <CameraView camera={camera} tracking={tracking} className="aspect-video w-full" />
          <Card>
            <dl className="grid grid-cols-2 gap-4 text-center text-lg">
              <div>
                <dt className="text-slate-400">Phase</dt>
                <dd className="text-xl font-semibold">{snapshot?.phase}</dd>
              </div>
              <div>
                <dt className="text-slate-400">Elapsed</dt>
                <dd className="text-xl font-semibold">{((snapshot?.elapsedMs ?? 0) / 1000).toFixed(1)}s</dd>
              </div>
            </dl>
          </Card>
          <StopButton onStop={handleStop} />
        </>
      )}

      {stage === 'finished' && result && (
        <>
          <Card>
            <CardHeading>{result.status === 'complete' ? 'Assessment complete' : result.status === 'invalid' ? 'Assessment invalid' : 'Assessment stopped'}</CardHeading>
            {result.invalidReason && <p className="text-red-300">{result.invalidReason}</p>}
            <p className="text-slate-300">Capture quality: {result.captureQuality.replace(/_/g, ' ')}</p>
            <p className="mt-2 text-lg">
              Total time: {result.metrics.totalTimeSeconds.value !== null ? `${(result.metrics.totalTimeSeconds.value as number).toFixed(1)}s` : 'unavailable'}
            </p>
          </Card>

          {result.observations.length > 0 && (
            <Card>
              <CardHeading>Movement observations</CardHeading>
              <ul className="list-disc space-y-1 pl-6 text-lg">
                {result.observations.map((o) => (
                  <li key={o.id}>{o.text}</li>
                ))}
              </ul>
            </Card>
          )}

          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => { setStage('setup'); setResult(null); }}>
              Repeat assessment
            </Button>
            <Button onClick={() => router.push('/assessments')} className="flex-1">
              Back to assessments
            </Button>
          </div>
        </>
      )}
    </main>
  );
}
