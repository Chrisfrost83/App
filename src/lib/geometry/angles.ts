import type { Point2D } from './vectors';

/**
 * Unsigned interior angle at vertex `b`, formed by rays b->a and b->c, in degrees.
 * Used for knee/hip/elbow style joint angles.
 */
export function jointAngle2D(a: Point2D, b: Point2D, c: Point2D): number | null {
  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };
  const mag1 = Math.hypot(v1.x, v1.y);
  const mag2 = Math.hypot(v2.x, v2.y);
  if (mag1 === 0 || mag2 === 0) return null;
  const dot = v1.x * v2.x + v1.y * v2.y;
  const cos = Math.min(1, Math.max(-1, dot / (mag1 * mag2)));
  return (Math.acos(cos) * 180) / Math.PI;
}

/**
 * Signed angle (degrees) of the segment a->b relative to vertical (0 = perfectly
 * upright, positive = leaning toward +x). Used for trunk orientation.
 */
export function segmentAngleFromVertical(a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const angleFromVertical = Math.atan2(dx, -dy);
  return (angleFromVertical * 180) / Math.PI;
}

/** Signed angle (degrees) of the segment a->b relative to horizontal. */
export function segmentAngleFromHorizontal(a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

/** Trunk angle: shoulder midpoint relative to hip midpoint, degrees from vertical. */
export function trunkAngle(shoulderMid: Point2D, hipMid: Point2D): number {
  return segmentAngleFromVertical(hipMid, shoulderMid);
}

/** Knee angle at the knee vertex, using hip-knee-ankle. */
export function kneeAngle(hip: Point2D, knee: Point2D, ankle: Point2D): number | null {
  return jointAngle2D(hip, knee, ankle);
}

/** Hip angle at the hip vertex, using shoulder-hip-knee. */
export function hipAngle(shoulder: Point2D, hip: Point2D, knee: Point2D): number | null {
  return jointAngle2D(shoulder, hip, knee);
}

/**
 * Ankle angle at the ankle vertex using knee-ankle-footIndex. Only reliable
 * when the foot index landmark is clearly visible (side-on views).
 */
export function ankleAngle(knee: Point2D, ankle: Point2D, footIndex: Point2D): number | null {
  return jointAngle2D(knee, ankle, footIndex);
}

export function leftRightDifference(left: number | null, right: number | null): number | null {
  if (left === null || right === null) return null;
  return left - right;
}
