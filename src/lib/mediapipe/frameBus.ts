import type { PoseFrameResult } from '@/types/landmarks';

export interface TrackingFrame {
  raw: PoseFrameResult;
  /** Smoothed + gap-interpolated landmarks used for geometry/state-machine decisions. */
  landmarks: PoseFrameResult['landmarks'];
  interpolated: boolean;
  gapTooLongForEvents: boolean;
  fps: number;
  delegate: 'GPU' | 'CPU' | null;
}

type Listener = (frame: TrackingFrame) => void;

/**
 * Lightweight pub-sub so the render loop can push a new frame ~30-60 times a
 * second to canvas overlays and assessment engines WITHOUT going through
 * React state/re-renders on every frame (see performance requirements,
 * spec section 20). Consumers that need to reflect data in the DOM should
 * throttle their own React state updates.
 */
export class FrameBus {
  private listeners = new Set<Listener>();
  private latest: TrackingFrame | null = null;

  publish(frame: TrackingFrame): void {
    this.latest = frame;
    for (const listener of this.listeners) listener(frame);
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getLatest(): TrackingFrame | null {
    return this.latest;
  }
}
