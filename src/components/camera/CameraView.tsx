'use client';

import { useEffect, useRef, useState } from 'react';
import type { UseCameraResult } from '@/hooks/useCamera';
import type { UsePoseTrackingResult } from '@/hooks/usePoseTracking';
import { SkeletonOverlay } from './SkeletonOverlay';

interface CameraViewProps {
  camera: UseCameraResult;
  tracking?: UsePoseTrackingResult;
  showSkeleton?: boolean;
  mirror?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export function CameraView({ camera, tracking, showSkeleton = true, mirror = true, className, children }: CameraViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 640, height: 480 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setSize({ width: Math.round(width), height: Math.round(height) });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className={`relative overflow-hidden rounded-2xl bg-black ${className ?? ''}`}>
      <video
        ref={(el) => camera.attachVideoElement(el)}
        playsInline
        muted
        autoPlay
        className="h-full w-full object-cover"
        style={mirror ? { transform: 'scaleX(-1)' } : undefined}
      />
      {showSkeleton && tracking && (
        <SkeletonOverlay frameBus={tracking.frameBus} width={size.width} height={size.height} mirror={mirror} />
      )}
      {children}
    </div>
  );
}
