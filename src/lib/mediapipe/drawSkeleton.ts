import { POSE_CONNECTIONS } from '@/types/landmarks';
import type { NormalizedLandmarkSet } from '@/types/landmarks';
import { TRACKING_THRESHOLDS } from '@/constants/thresholds';

export interface DrawSkeletonOptions {
  interpolated: boolean;
  mirror: boolean;
}

/** Draws the MediaPipe pose skeleton (official connections) and joints onto a canvas. */
export function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: NormalizedLandmarkSet | null,
  width: number,
  height: number,
  options: DrawSkeletonOptions
): void {
  ctx.clearRect(0, 0, width, height);
  if (!landmarks) return;

  ctx.save();
  if (options.mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }

  const lineColor = options.interpolated ? 'rgba(250, 204, 21, 0.75)' : 'rgba(56, 189, 248, 0.9)';
  const jointColorGood = options.interpolated ? 'rgba(250, 204, 21, 0.95)' : 'rgba(94, 234, 212, 0.95)';
  const jointColorLow = 'rgba(248, 113, 113, 0.85)';

  ctx.lineWidth = Math.max(2, width * 0.004);
  ctx.strokeStyle = lineColor;
  ctx.beginPath();
  for (const [a, b] of POSE_CONNECTIONS) {
    const p1 = landmarks[a];
    const p2 = landmarks[b];
    if (!p1 || !p2) continue;
    if ((p1.visibility ?? 1) < TRACKING_THRESHOLDS.minLandmarkVisibility) continue;
    if ((p2.visibility ?? 1) < TRACKING_THRESHOLDS.minLandmarkVisibility) continue;
    ctx.moveTo(p1.x * width, p1.y * height);
    ctx.lineTo(p2.x * width, p2.y * height);
  }
  ctx.stroke();

  const radius = Math.max(3, width * 0.006);
  for (const lm of landmarks) {
    const visible = (lm.visibility ?? 1) >= TRACKING_THRESHOLDS.minLandmarkVisibility;
    ctx.fillStyle = visible ? jointColorGood : jointColorLow;
    ctx.beginPath();
    ctx.arc(lm.x * width, lm.y * height, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
