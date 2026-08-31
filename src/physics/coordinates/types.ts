import type { ConvexFixture } from "../geometry/convex-fixture";

/**
 * Coordinate conventions (frame-local space, Y increases downward):
 *
 * Figma relativeTransform:
 *   [[cos θ, sin θ, tx], [-sin θ, cos θ, ty]]
 *   node.rotation = atan2(-m10, m00)
 *
 * Planck.js (Box2D) colliders use body center + angle + box/circle fixtures.
 * Y-axis and rotation conversions happen only in planck-transform.ts.
 * Motion bake uses Figma transform-origin math (see figma-transform.ts).
 */
export interface Vector2 {
  x: number;
  y: number;
}

export interface Transform2D {
  /** Center position in frame-local coordinates. */
  x: number;
  y: number;
  /** Rotation in degrees. */
  rotation: number;
}

export interface Size2D {
  width: number;
  height: number;
}

export interface FigmaNodeGeometry {
  figmaNodeId: string;
  /** Top-left of the axis-aligned bounds in frame-local space. */
  topLeft: Vector2;
  size: Size2D;
  /** Center in frame-local space. */
  center: Vector2;
  rotationDegrees: number;
  /** World-space corners from relativeTransform, matching the Figma outline. */
  corners: Vector2[];
  /** Compound convex collider pieces for polygon bodies. */
  fixtures?: ConvexFixture[];
}
