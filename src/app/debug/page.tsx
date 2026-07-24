'use client';

import { useEffect, useState } from 'react';
import { useCamera } from '@/hooks/useCamera';
import { usePoseTracking } from '@/hooks/usePoseTracking';
import { CameraView } from '@/components/camera/CameraView';
import { Card, CardHeading } from '@/components/shared/Card';
import { Button } from '@/components/shared/Button';
import { BackLink } from '@/components/shared/BackLink';
import { POSE_LANDMARK_NAMES, PoseLandmarkIndex } from '@/types/landmarks';
import { TRACKING_THRESHOLDS, SIT_TO_STAND_THRESHOLDS, TUG_THRESHOLDS, TANDEM_BALANCE_THRESHOLDS } from '@/constants/thresholds';
import { downloadTextFile } from '@/lib/recording/exportSession';
import type { TrackingFrame } from '@/lib/mediapipe/frameBus';

export default function DebugPage() {
  const camera = useCamera();
  const tracking = usePoseTracking(camera.videoRef, camera.status === 'ready');
  const [frame, setFrame] = useState<TrackingFrame | null>(null);

  useEffect(() => {
    camera.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let lastUpdate = 0;
    const unsubscribe = tracking.frameBus.subscribe((f) => {
      if (f.raw.timestampMs - lastUpdate < 150) return;
      lastUpdate = f.raw.timestampMs;
      setFrame(f);
    });
    return unsubscribe;
  }, [tracking.frameBus]);

  function downloadReport() {
    const report = {
      generatedAt: new Date().toISOString(),
      delegate: tracking.delegate,
      fps: tracking.fps,
      modelStatus: tracking.modelStatus,
      thresholds: { TRACKING_THRESHOLDS, SIT_TO_STAND_THRESHOLDS, TUG_THRESHOLDS, TANDEM_BALANCE_THRESHOLDS },
      lastFrame: frame,
    };
    downloadTextFile('movement-intelligence-debug-report.json', JSON.stringify(report, null, 2), 'application/json');
  }

  return (
    <main id="main-content" tabIndex={-1} className="mx-auto flex min-h-screen max-w-5xl flex-col gap-6 px-4 py-10">
      <BackLink href="/" label="Back to welcome" />
      <h1 className="text-3xl font-bold">Developer debug mode</h1>
      <p className="text-slate-400">Shows raw MediaPipe output, filtered trajectories and active thresholds for validation.</p>

      {camera.status === 'ready' && <CameraView camera={camera} tracking={tracking} className="aspect-video w-full max-w-2xl" />}

      <Card>
        <CardHeading>Pipeline status</CardHeading>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <dt className="text-slate-400">Model</dt>
          <dd>{tracking.modelStatus}</dd>
          <dt className="text-slate-400">Delegate</dt>
          <dd>{tracking.delegate ?? '—'}</dd>
          <dt className="text-slate-400">FPS</dt>
          <dd>{tracking.fps}</dd>
          <dt className="text-slate-400">Inference latency (last frame)</dt>
          <dd>{frame?.raw.inferenceLatencyMs.toFixed(1) ?? '—'} ms</dd>
          <dt className="text-slate-400">Inference latency (rolling avg)</dt>
          <dd>{tracking.avgInferenceLatencyMs.toFixed(1)} ms</dd>
          <dt className="text-slate-400">Low performance</dt>
          <dd>{tracking.lowPerformance ? 'yes' : 'no'}</dd>
          <dt className="text-slate-400">Interpolated frame</dt>
          <dd>{frame?.interpolated ? 'yes' : 'no'}</dd>
          <dt className="text-slate-400">Gap too long for events</dt>
          <dd>{frame?.gapTooLongForEvents ? 'yes' : 'no'}</dd>
        </dl>
        <Button className="mt-4" size="md" onClick={downloadReport}>
          Download debug report
        </Button>
      </Card>

      <Card>
        <CardHeading>Landmarks (33)</CardHeading>
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-slate-900">
              <tr>
                <th className="p-2">#</th>
                <th className="p-2">Name</th>
                <th className="p-2">x</th>
                <th className="p-2">y</th>
                <th className="p-2">z</th>
                <th className="p-2">visibility</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(PoseLandmarkIndex)
                .filter((v): v is number => typeof v === 'number')
                .map((index) => {
                  const lm = frame?.landmarks?.[index];
                  return (
                    <tr key={index} className="border-t border-slate-800">
                      <td className="p-2">{index}</td>
                      <td className="p-2">{POSE_LANDMARK_NAMES[index as PoseLandmarkIndex]}</td>
                      <td className="p-2">{lm ? lm.x.toFixed(3) : '—'}</td>
                      <td className="p-2">{lm ? lm.y.toFixed(3) : '—'}</td>
                      <td className="p-2">{lm ? lm.z.toFixed(3) : '—'}</td>
                      <td className="p-2">{lm?.visibility !== undefined ? lm.visibility.toFixed(2) : '—'}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </Card>
    </main>
  );
}
