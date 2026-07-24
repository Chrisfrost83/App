'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { SitToStandEngine } from '@/assessments/sit-to-stand/engine';
import { SIT_TO_STAND_THRESHOLDS, REQUIRED_LANDMARK_GROUPS } from '@/constants/thresholds';
import { scoreCaptureQuality } from '@/lib/assessment-engine/qualityScoring';
import { QualityCollector } from '@/lib/assessment-engine/qualityCollector';
import type { AssessmentResultBase } from '@/types/assessment';

const REQUIRED_GROUPS = REQUIRED_LANDMARK_GROUPS['sit-to-stand'];
type Stage = 'setup' | 'countdown' | 'active' | 'finished';

export default function SitToStandPage() {
  const router = useRouter();
  const { recordResult } = useSession();
  const camera = useCamera();
  const tracking = usePoseTracking(camera.videoRef, camera.status === 'ready');
  const quality = useTrackingQuality(tracking.frameBus, REQUIRED_GROUPS);
  const speech = useSpeech();

  const [stage, setStage] = useState<Stage>('setup');
  const [armsUsed, setArmsUsed] = useState(false);
  const [countdown, setCountdown] = useState<number>(SIT_TO_STAND_THRESHOLDS.countdownSeconds);
  const [result, setResult] = useState<AssessmentResultBase | null>(null);

  const engineRef = useRef<SitToStandEngine | null>(null);
  const collectorRef = useRef<QualityCollector | null>(null);
  const startedAtRef = useRef<string>('');

  useEffect(() => {
    camera.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (stage !== 'countdown') return;
    if (countdown <= 0) {
      engineRef.current = new SitToStandEngine({ armsUsed });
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

  const getSnapshot = useCallback((engine: SitToStandEngine) => engine.getSnapshot(), []);
  const snapshot = useEngineDriver(tracking.frameBus, engineRef, stage === 'active', getSnapshot);

  const finalize = useCallback(
    (status: 'complete' | 'invalid' | 'stopped') => {
      const engine = engineRef.current;
      if (!engine) return;
      const { metrics, observations } = engine.computeMetrics();
      const factors = collectorRef.current!.build(status === 'complete', false);
      const { quality: captureQuality, notes } = scoreCaptureQuality(factors);

      const finalResult: AssessmentResultBase = {
        assessmentType: 'sit-to-stand',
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
    engineRef.current?.stop('user');
    finalize('stopped');
  }

  function beginCountdown() {
    setCountdown(SIT_TO_STAND_THRESHOLDS.countdownSeconds);
    setStage('countdown');
    speech.speak(
      'Sit fully back on the chair. When the countdown finishes, stand up fully and sit down five times at a comfortable, safe pace. Stop immediately if you feel unsafe, dizzy or unwell.'
    );
  }

  function adjustRepCount(delta: number) {
    if (!result) return;
    const repMatch = Object.keys(result.metrics).filter((k) => /^rep\d+DurationSeconds$/.test(k)).length;
    const newCount = Math.max(0, repMatch + delta);
    const corrected: AssessmentResultBase = {
      ...result,
      manuallyCorrected: true,
      reviewerNotes: `Repetition count manually adjusted to ${newCount}.`,
    };
    setResult(corrected);
    recordResult(corrected);
  }

  const requiredGroupsLabel = useMemo(() => REQUIRED_GROUPS.join(', '), []);

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-10 pb-24">
      {stage === 'setup' && <BackLink href="/assessments" label="Back to assessments" />}
      <h1 className="text-3xl font-bold">Five-Times Sit-to-Stand</h1>

      {stage === 'setup' && (
        <>
          <p className="text-lg text-slate-300">
            Place a stable chair, ideally against a wall, with the camera positioned side-on or at a slight front-side
            angle so your whole body and feet are visible. We need: {requiredGroupsLabel}.
          </p>
          <SafetyBanner message="Stop immediately if you feel unsafe, dizzy or unwell." />
          {camera.status === 'ready' && <CameraView camera={camera} tracking={tracking} className="aspect-video w-full" />}

          <Card>
            <CardHeading>Movement support</CardHeading>
            <label className="flex min-h-11 items-center gap-3 rounded-lg p-2 text-lg hover:bg-slate-800">
              <input
                type="checkbox"
                className="h-6 w-6 shrink-0 accent-sky-500"
                checked={armsUsed}
                onChange={(e) => setArmsUsed(e.target.checked)}
              />
              I plan to use the chair arms or another support to help me stand.
            </label>
          </Card>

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
            <dl className="grid grid-cols-3 gap-4 text-center text-lg">
              <div>
                <dt className="text-slate-400">Repetitions</dt>
                <dd className="text-3xl font-bold">{snapshot?.repCount ?? 0} / 5</dd>
              </div>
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
            <div className="mt-4 flex items-center gap-3">
              <span className="text-slate-400">Correct repetition count:</span>
              <Button size="md" variant="secondary" aria-label="Decrease repetition count by one" onClick={() => adjustRepCount(-1)}>
                −1
              </Button>
              <Button size="md" variant="secondary" aria-label="Increase repetition count by one" onClick={() => adjustRepCount(1)}>
                +1
              </Button>
            </div>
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
