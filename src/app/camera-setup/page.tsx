'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCamera } from '@/hooks/useCamera';
import { usePoseTracking } from '@/hooks/usePoseTracking';
import { useTrackingQuality } from '@/hooks/useTrackingQuality';
import { CameraView } from '@/components/camera/CameraView';
import { Button } from '@/components/shared/Button';
import { Card, CardHeading } from '@/components/shared/Card';
import { BackLink } from '@/components/shared/BackLink';
import { ProgressSteps } from '@/components/shared/ProgressSteps';
import { PerformanceWarning } from '@/components/shared/PerformanceWarning';
import { JOURNEY_STEPS } from '@/constants/journey';
import { useEffect } from 'react';

const GENERAL_REQUIRED_GROUPS = ['shoulders', 'hips', 'knees', 'ankles', 'heels', 'feet'] as const;

export default function CameraSetupPage() {
  const router = useRouter();
  const camera = useCamera();
  const tracking = usePoseTracking(camera.videoRef, camera.status === 'ready');
  const quality = useTrackingQuality(tracking.frameBus, GENERAL_REQUIRED_GROUPS);

  useEffect(() => {
    camera.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-10">
      <ProgressSteps steps={[...JOURNEY_STEPS]} currentIndex={1} />
      <BackLink href="/" label="Back to welcome" />
      <h1 className="text-3xl font-bold">Camera setup</h1>
      <p className="text-lg text-slate-300">
        Position your camera so your whole body, including your feet, is visible. The skeleton overlay confirms what the
        model can currently track.
      </p>

      {camera.error && (
        <Card className="border-red-600 bg-red-950/40">
          <p className="text-lg text-red-100">{camera.error.message}</p>
          <Button className="mt-4" onClick={() => camera.start()}>
            Try again
          </Button>
        </Card>
      )}

      {camera.status === 'ready' && (
        <>
          <CameraView camera={camera} tracking={tracking} className="aspect-video w-full" />

          <Card>
            <CardHeading>Model &amp; tracking status</CardHeading>
            <dl className="grid grid-cols-2 gap-3 text-lg">
              <dt className="text-slate-400">Pose model</dt>
              <dd>
                {tracking.modelStatus === 'ready'
                  ? `Loaded (${tracking.delegate ?? 'CPU'} delegate)`
                  : tracking.modelStatus === 'error'
                    ? `Failed to load: ${tracking.modelError}`
                    : 'Loading…'}
              </dd>
              <dt className="text-slate-400">Person detected</dt>
              <dd>{quality.personDetected ? 'Yes' : 'No'}</dd>
              <dt className="text-slate-400">Frame rate</dt>
              <dd>{quality.fps} fps</dd>
              <dt className="text-slate-400">Tracking stable for</dt>
              <dd>{quality.sustainedGoodSeconds.toFixed(1)}s</dd>
              <dt className="text-slate-400">Inference latency</dt>
              <dd>{tracking.avgInferenceLatencyMs.toFixed(0)} ms</dd>
            </dl>
          </Card>

          {tracking.lowPerformance && <PerformanceWarning camera={camera} />}

          {quality.issues.length > 0 && (
            <Card className="border-amber-500 bg-amber-950/30">
              <CardHeading>Positioning guidance</CardHeading>
              <ul className="list-disc space-y-1 pl-6 text-lg text-amber-100">
                {quality.issues.map((issue) => (
                  <li key={issue.id}>{issue.message}</li>
                ))}
              </ul>
            </Card>
          )}

          <div className="flex gap-3">
            <Button variant="secondary" onClick={() => camera.switchCamera()} disabled={camera.devices.length < 2}>
              Switch camera
            </Button>
            <Button onClick={() => router.push('/safety-check')} disabled={!quality.readyToStart} className="flex-1">
              {quality.readyToStart ? 'Continue to safety check' : 'Waiting for stable tracking…'}
            </Button>
          </div>

          <p className="text-slate-500">
            <Link href="/debug" className="underline decoration-slate-600 underline-offset-4 hover:text-slate-300">
              Open developer debug mode
            </Link>
          </p>
        </>
      )}
    </main>
  );
}
