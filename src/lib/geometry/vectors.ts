export interface Point2D {
  x: number;
  y: number;
}

export interface Point3D extends Point2D {
  z: number;
}

export function distance2D(a: Point2D, b: Point2D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function distance3D(a: Point3D, b: Point3D): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export function midpoint2D(a: Point2D, b: Point2D): Point2D {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function midpoint3D(a: Point3D, b: Point3D): Point3D {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
}

/**
 * Expresses a raw distance as a multiple of a reference (normalising) length,
 * e.g. shoulder width, so it is comparable across camera distances.
 */
export function normalizedDistance(rawDistance: number, referenceLength: number): number | null {
  if (!Number.isFinite(referenceLength) || referenceLength <= 0) return null;
  return rawDistance / referenceLength;
}

export function verticalDisplacement(a: Point2D, b: Point2D): number {
  return b.y - a.y;
}

export function horizontalDisplacement(a: Point2D, b: Point2D): number {
  return b.x - a.x;
}
