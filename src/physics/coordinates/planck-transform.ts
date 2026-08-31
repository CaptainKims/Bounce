/**
 * Coordinate boundary between Figma physics space and Planck.js (Box2D).
 *
 * All conversions live here — nowhere else in the app should negate axes for
 * Planck.
 *
 * FIGMA PHYSICS SPACE (application-wide):
 *   - 1 unit = 1 pixel
 *   - X increases right, Y increases downward
 *   - Rotation: continuous degrees, clockwise positive (node.rotation)
 *   - Linear velocity: px/ms
 *   - Angular velocity: rad/ms, clockwise positive
 *
 * PLANCK SPACE (PlanckPhysicsEngine internal only):
 *   - 1 unit = 1 pixel
 *   - X increases right, Y increases upward (Box2D default)
 *   - Rotation: radians — same CW/CCW sign as Figma when combined with Y flip
 *   - Linear velocity: px/s
 *   - Angular velocity: rad/s, counter-clockwise positive
 *   - Gravity: px/s²
 */

import { degreesToRadians, radiansToDegrees } from "./coordinate-converter";
import { GRAVITY_UNITS_TO_PX_PER_SEC2 } from "./gravity-config";
import type { Vector2 } from "./types";

export function figmaPositionToPlanck(position: Vector2): Vector2 {
  return { x: position.x, y: -position.y };
}

export function planckPositionToFigma(position: Vector2): Vector2 {
  return { x: position.x, y: -position.y };
}

/** Local offset in body space (Y-down figma-style → Y-up Planck body local). */
export function figmaLocalOffsetToPlanck(local: Vector2): Vector2 {
  return { x: local.x, y: -local.y };
}

export function figmaRotationDegreesToPlanckRadians(degrees: number): number {
  return degreesToRadians(degrees);
}

export function planckRadiansToFigmaRotationDegrees(radians: number): number {
  return radiansToDegrees(radians);
}

/** UI gravity units → Planck world gravity (px/s², Y-up). */
export function figmaGravityToPlanck(gravityX: number, gravityY: number): Vector2 {
  return {
    x: gravityX * GRAVITY_UNITS_TO_PX_PER_SEC2,
    y: -gravityY * GRAVITY_UNITS_TO_PX_PER_SEC2,
  };
}

export function figmaLinearVelocityToPlanck(vxPxPerMs: number, vyPxPerMs: number): Vector2 {
  return { x: vxPxPerMs * 1000, y: -vyPxPerMs * 1000 };
}

export function planckLinearVelocityToFigma(vxPxPerSec: number, vyPxPerSec: number): Vector2 {
  return { x: vxPxPerSec / 1000, y: -vyPxPerSec / 1000 };
}

export function figmaAngularVelocityToPlanck(radPerMs: number): number {
  return radPerMs * 1000;
}

export function planckAngularVelocityToFigma(radPerSec: number): number {
  return radPerSec / 1000;
}

/** World-space corners of a centered box body in Figma coordinates. */
export function figmaCornersFromPlanckBoxBody(
  getWorldPoint: (local: Vector2) => Vector2,
  halfWidth: number,
  halfHeight: number,
): Vector2[] {
  const planckLocalCorners = [
    { x: -halfWidth, y: halfHeight },
    { x: halfWidth, y: halfHeight },
    { x: halfWidth, y: -halfHeight },
    { x: -halfWidth, y: -halfHeight },
  ];

  return planckLocalCorners.map((local) => {
    const world = getWorldPoint(local);
    return planckPositionToFigma({ x: world.x, y: world.y });
  });
}
