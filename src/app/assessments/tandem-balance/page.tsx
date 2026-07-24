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
import { TandemBalanceEngine } from '@/assessments/tandem-balance/engine';
import type { StanceVariation } from '@/assessments/tandem-balance/types';
import { REQUIRED_LANDMARK_GROUPS, TANDEM_BALANCE_THRESHOLDS } from '@/constants/thresholds';
import { scoreCaptureQuality } from '@/lib/assessment-engine/qualityScoring';
import { QualityCollector } from '@/lib/assessment-engine/qualityCollector';
import type { AssessmentResultBase } from '@/types/assessment';

const REQUIRED_GROUPS = REQUIRED_LANDMARK_GROUPS['tandem-balance'];
type Stage = 'setup' | 'active' | 'finished';

const STANCE_OPTIONS: { value: StanceVariation; label: string; description: string }[] = [
  { value: 'tandem', label: 'Tandem stance', description: 'One foot directly in front of the other, heel to toe.' },
  { value: 'semi-tandem', label: 'Semi-tandem stance', description: 'One foot partly in front of the other. An easier alternative.' },
  { value: 'feet-together', label: 'Feet-together stance', description: 'Feet together, side by side. The easiest alternative.' },
];

export default function TandemBalancePage() {
  const router = useRouter();
  const { recordResult } = useSession();
  const camera = useCamera();
  const tracking = usePoseTracking(camera.videoRef, camera.status === 'ready');
  const quality = useTrackingQuality(tracking.frameBus, REQUIRED_GROUPS);
  const speech = useSpeech();

  const [stage, setStage] = useState<Stage>('setup');
  const [stanceVariation, setStanceVariation] = useState<StanceVariation>('semi-tandem');
  const [result, setResult] = useState<AssessmentResultBase | null>(null);

  const engineRef = useRef<TandemBalanceEngine | null>(null);
  const collectorRef = useRef<QualityCollector | null>(null);
  const startedAtRef = useRef<string>('');

  useEffect(() => {
    camera.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (stage !== 'active') return;
    const unsubscribe = tracking.frameBus.subscribe((frame) => collectorRef.current?.observe(frame));
    return unsubscribe;
  }, [stage, tracking.frameBus]);

  const getSnapshot = useCallback((engine: TandemBalanceEngine) => engine.getSnapshot(), []);
  const snapshot = useEngineDriver(tracking.frameBus, engineRef, stage === 'active', getSnapshot);

  const finalize = useCallback(
    (status: 'complete' | 'invalid' | 'stopped') => {
      const engine = engineRef.current;
      if (!engine) return;
      const { metrics, observations } = engine.computeMetrics();
      const factors = collectorRef.current!.build(status === 'complete', false);
      const { quality: captureQuality, notes } = scoreCaptureQuality(factors);

      const finalResult: AssessmentResultBase = {
        assessmentType: 'tandem-balance',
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

  function beginPositioning() {
    engineRef.current = new TandemBalanceEngine({ stanceVariation });
    collectorRef.current = new QualityCollector(REQUIRED_GROUPS);
    startedAtRef.current = new Date().toISOString();
    setStage('active');
    speech.speak(
      'Place one foot directly or partly in front of the other, using the selected stance. Hold a stable support while getting into position. Release the support only when ready and hold the position for up to ten seconds. Take support immediately if needed.'
    );
  }

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-10 pb-24">
      {stage === 'setup' && <BackLink href="/assessments" label="Back to assessments" />}
      <h1 className="text-3xl font-bold">Tandem Stance Balance Hold</h1>

      {stage === 'setup' && (
        <>
          <SafetyBanner message="Perform beside a stable support. Have another person nearby where appropriate. Do not attempt this if you have been advised not to by a qualified professional. Take support at any time." />
          <Card>
            <CardHeading>Choose a stance</CardHeading>
            <div className="grid gap-3">
              {STANCE_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={`flex min-h-11 cursor-pointer flex-col rounded-xl border p-4 ${
                    stanceVariation === opt.value ? 'border-sky-400 bg-sky-950/40' : 'border-slate-700'
                  }`}
                >
                  <span className="flex items-center gap-3 text-lg font-semibold">
                    <input
                      type="radio"
                      name="stance"
                      className="h-6 w-6 shrink-0 accent-sky-500"
                      checked={stanceVariation === opt.value}
                      onChange={() => setStanceVariation(opt.value)}
                    />
                    {opt.label}
                  </span>
                  <span className="ml-9 text-slate-400">{opt.description}</span>
                </label>
              ))}
            </div>
          </Card>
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

          <Button onClick={beginPositioning} disabled={!quality.readyToStart}>
            {quality.readyToStart ? 'Continue' : 'Waiting for stable tracking…'}
          </Button>
        </>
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
                <dt className="text-slate-400">Hold time</dt>
                <dd className="text-xl font-semibold">
                  {(snapshot?.holdElapsedSeconds ?? 0).toFixed(1)}s / {TANDEM_BALANCE_THRESHOLDS.targetHoldSeconds}s
                </dd>
              </div>
            </dl>
            {(snapshot?.phase === 'SUPPORTED_POSITIONING' || snapshot?.phase === 'READY') && (
              <p className="mt-3 text-center text-slate-300">
                Settled for {(snapshot?.settledSeconds ?? 0).toFixed(1)}s. The hold starts automatically once you are
                settled, or press the button below when ready.
              </p>
            )}
            <div className="mt-4 flex justify-center gap-3">
              {(snapshot?.phase === 'SUPPORTED_POSITIONING' || snapshot?.phase === 'READY') && (
                <Button size="md" onClick={() => engineRef.current?.manualStartHold(performance.now())}>
                  I&apos;m ready — start hold
                </Button>
              )}
              {(snapshot?.phase === 'HOLDING' || snapshot?.phase === 'HOLD_STARTED') && (
                <Button size="md" variant="secondary" onClick={() => engineRef.current?.reportSupportTaken(performance.now())}>
                  I took support
                </Button>
              )}
            </div>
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
              Hold time: {result.metrics.totalUnsupportedHoldSeconds.value !== null ? `${(result.metrics.totalUnsupportedHoldSeconds.value as number).toFixed(1)}s` : 'unavailable'}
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
