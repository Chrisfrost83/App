'use client';

import { useEffect, useRef } from 'react';
import type { FrameBus } from '@/lib/mediapipe/frameBus';
import { drawSkeleton } from '@/lib/mediapipe/drawSkeleton';

interface SkeletonOverlayProps {
  frameBus: FrameBus;
  width: number;
  height: number;
  mirror?: boolean;
}

/**
 * Canvas overlay that redraws the skeleton every published frame via direct
 * canvas calls, deliberately bypassing React state so per-frame updates never
 * trigger a React re-render (see performance requirements, spec section 20).
 */
export function SkeletonOverlay({ frameBus, width, height, mirror = true }: SkeletonOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const unsubscribe = frameBus.subscribe((frame) => {
      drawSkeleton(ctx, frame.landmarks, width, height, { interpolated: frame.interpolated, mirror });
    });

    return unsubscribe;
  }, [frameBus, width, height, mirror]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
