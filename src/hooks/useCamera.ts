'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { PERFORMANCE_THRESHOLDS } from '@/constants/thresholds';

export type CameraErrorKind =
  | 'permission-denied'
  | 'no-camera'
  | 'unsupported-browser'
  | 'unknown';

export interface CameraError {
  kind: CameraErrorKind;
  message: string;
}

export interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  /** Stable callback ref for the <video> element - attach via `ref={camera.attachVideoElement}`. */
  attachVideoElement: (el: HTMLVideoElement | null) => void;
  status: 'idle' | 'requesting' | 'ready' | 'error';
  error: CameraError | null;
  devices: MediaDeviceInfo[];
  activeDeviceId: string | null;
  /** 'reduced' once the user has opted to lower camera resolution for performance. */
  quality: 'standard' | 'reduced';
  start: (deviceId?: string, facingMode?: 'user' | 'environment') => Promise<void>;
  stop: () => void;
  switchCamera: () => Promise<void>;
  /** Graceful performance mitigation: restarts the current camera at a lower resolution. */
  requestLowerQuality: () => Promise<void>;
}

export function useCamera(): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<UseCameraResult['status']>('idle');
  const [error, setError] = useState<CameraError | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);
  const [quality, setQuality] = useState<'standard' | 'reduced'>('standard');
  const qualityRef = useRef<'standard' | 'reduced'>('standard');

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const list = await navigator.mediaDevices.enumerateDevices();
    setDevices(list.filter((d) => d.kind === 'videoinput'));
  }, []);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setStatus('idle');
  }, []);

  const start = useCallback(
    async (deviceId?: string, facingMode: 'user' | 'environment' = 'user') => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError({ kind: 'unsupported-browser', message: 'This browser does not support camera access.' });
        setStatus('error');
        return;
      }

      setStatus('requesting');
      setError(null);
      stop();

      try {
        const idealSize =
          qualityRef.current === 'reduced'
            ? PERFORMANCE_THRESHOLDS.reducedQualityConstraints
            : { width: 1280, height: 720 };
        const constraints: MediaStreamConstraints = {
          video: deviceId
            ? { deviceId: { exact: deviceId }, width: { ideal: idealSize.width }, height: { ideal: idealSize.height } }
            : { facingMode, width: { ideal: idealSize.width }, height: { ideal: idealSize.height } },
          audio: false,
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const track = stream.getVideoTracks()[0];
        setActiveDeviceId(track?.getSettings().deviceId ?? null);
        await refreshDevices();
        setStatus('ready');
      } catch (err) {
        const domError = err as DOMException;
        if (domError.name === 'NotAllowedError' || domError.name === 'PermissionDeniedError') {
          setError({ kind: 'permission-denied', message: 'Camera access was denied. Please allow camera access to continue.' });
        } else if (domError.name === 'NotFoundError' || domError.name === 'DevicesNotFoundError') {
          setError({ kind: 'no-camera', message: 'No camera was found on this device.' });
        } else {
          setError({ kind: 'unknown', message: domError.message || 'Unable to access the camera.' });
        }
        setStatus('error');
      }
    },
    [refreshDevices, stop]
  );

  const attachVideoElement = useCallback((el: HTMLVideoElement | null) => {
    videoRef.current = el;
    // The <video> element can mount after the stream is already available
    // (e.g. it is only rendered once `status === 'ready'`) - attach here too
    // so the stream is never silently dropped depending on render order.
    if (el && streamRef.current) {
      el.srcObject = streamRef.current;
      el.play().catch(() => {});
    }
  }, []);

  const switchCamera = useCallback(async () => {
    if (devices.length < 2) return;
    const currentIndex = devices.findIndex((d) => d.deviceId === activeDeviceId);
    const next = devices[(currentIndex + 1) % devices.length];
    await start(next.deviceId);
  }, [devices, activeDeviceId, start]);

  const requestLowerQuality = useCallback(async () => {
    if (qualityRef.current === 'reduced') return;
    qualityRef.current = 'reduced';
    setQuality('reduced');
    await start(activeDeviceId ?? undefined);
  }, [activeDeviceId, start]);

  useEffect(() => {
    return () => stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    videoRef,
    attachVideoElement,
    status,
    error,
    devices,
    activeDeviceId,
    quality,
    start,
    stop,
    switchCamera,
    requestLowerQuality,
  };
}
