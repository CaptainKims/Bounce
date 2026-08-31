import { degreesToRadians } from "./coordinate-converter";
import { figmaCornersFromCenter } from "./figma-transform";
import type { Vector2 } from "./types";

/**
 * Screen-space conventions (Y increases downward):
 * - Figma node.rotation: θ degrees, matrix [[cos θ, sin θ], [-sin θ, cos θ]]
 * - Engine Body.angle: α radians, uses corner vertices for colliders
 * - Motion ROTATION: delta keyframes in Figma node.rotation space
 */

export interface RectangleColliderSpec {
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  /** Clockwise degrees in frame-local space. */
  rotationDegrees: number;
}

export interface ColliderCornerSet {
  center: Vector2;
  width: number;
  height: number;
  rotationDegrees: number;
  corners: Vector2[];
}

/** World-space corners from center + size + Figma node.rotation. */
export function cornersFromRectangleSpec(
  spec: RectangleColliderSpec,
): Vector2[] {
  return figmaCornersFromCenter(
    { x: spec.centerX, y: spec.centerY },
    spec.width,
    spec.height,
    spec.rotationDegrees,
  );
}

export function colliderSpecFromRectangleSpec(
  spec: RectangleColliderSpec,
): ColliderCornerSet {
  return {
    center: { x: spec.centerX, y: spec.centerY },
    width: spec.width,
    height: spec.height,
    rotationDegrees: spec.rotationDegrees,
    corners: cornersFromRectangleSpec(spec),
  };
}

export function maxCornerDistance(a: Vector2[], b: Vector2[]): number {
  if (a.length === 0 || b.length === 0) {
    return Number.POSITIVE_INFINITY;
  }

  let max = 0;
  for (const corner of a) {
    const nearest = b.reduce((best, candidate) => {
      const distance = Math.hypot(candidate.x - corner.x, candidate.y - corner.y);
      return distance < best ? distance : best;
    }, Number.POSITIVE_INFINITY);
    max = Math.max(max, nearest);
  }
  return max;
}

export function cornersMatchWithinTolerance(
  figmaCorners: Vector2[],
  engineCorners: Vector2[],
  tolerancePx = 1,
): boolean {
  return maxCornerDistance(figmaCorners, engineCorners) <= tolerancePx;
}

/**
 * Rotates a unit vector by θ (CW, Y-down) and returns the visual turn direction.
 * For +10° CW, the +X axis should rotate toward +Y (down-right in screen space).
 */
export function rotateVectorClockwiseDegrees(
  vector: Vector2,
  degrees: number,
): Vector2 {
  const radians = degreesToRadians(degrees);
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return {
    x: cos * vector.x - sin * vector.y,
    y: sin * vector.x + cos * vector.y,
  };
}

/** True when vector rotated by +Δ points further downward (CW in Y-down for +X start). */
export function isClockwiseTurnFromVector(
  from: Vector2,
  to: Vector2,
): boolean {
  return from.x * to.y - from.y * to.x > 0;
}
