import { degreesToRadians, radiansToDegrees } from "./coordinate-converter";
import type { Vector2 } from "./types";

/**
 * Figma relativeTransform (official):
 *   x' = m00·x + m01·y + m02
 *   y' = m10·x + m11·y + m12
 *
 * Pure rotation:
 *   m00 = cos θ, m01 = sin θ
 *   m10 = −sin θ, m11 = cos θ
 *
 * node.rotation = atan2(−m10, m00) = θ (degrees, CW in Y-down space)
 *
 * This differs from Matter.js rectangle orientation which uses:
 *   x' = cos α·x − sin α·y
 *   y' = sin α·x + cos α·y
 *
 * Do NOT decompose Figma transforms into Matter rectangles — use corner
 * vertices from relativeTransform for colliders instead.
 */

export function figmaRotationFromTransform(transform: Transform): number {
  return radiansToDegrees(Math.atan2(-transform[1][0], transform[0][0]));
}

export function transformLocalPoint(
  transform: Transform,
  local: Vector2,
): Vector2 {
  return {
    x:
      transform[0][0] * local.x +
      transform[0][1] * local.y +
      transform[0][2],
    y:
      transform[1][0] * local.x +
      transform[1][1] * local.y +
      transform[1][2],
  };
}

export function transformLocalOffset(
  rotationDegrees: number,
  local: Vector2,
): Vector2 {
  const radians = degreesToRadians(rotationDegrees);
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return {
    x: cos * local.x + sin * local.y,
    y: -sin * local.x + cos * local.y,
  };
}

/** Figma transform-origin (local 0,0) from center + node.rotation. */
export function figmaOriginFromCenter(
  center: Vector2,
  width: number,
  height: number,
  rotationDegrees: number,
): Vector2 {
  const offset = transformLocalOffset(rotationDegrees, {
    x: -width / 2,
    y: -height / 2,
  });
  return {
    x: center.x + offset.x,
    y: center.y + offset.y,
  };
}

/** Center from Figma transform-origin + node.rotation. */
export function figmaCenterFromOrigin(
  origin: Vector2,
  width: number,
  height: number,
  rotationDegrees: number,
): Vector2 {
  const offset = transformLocalOffset(rotationDegrees, {
    x: width / 2,
    y: height / 2,
  });
  return {
    x: origin.x + offset.x,
    y: origin.y + offset.y,
  };
}

/** Build relativeTransform from center + Figma node.rotation (matches Figma matrix). */
export function relativeTransformFromCenter(
  center: Vector2,
  width: number,
  height: number,
  rotationDegrees: number,
): Transform {
  const radians = degreesToRadians(rotationDegrees);
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const originX = center.x - (cos * halfWidth + sin * halfHeight);
  const originY = center.y - (-sin * halfWidth + cos * halfHeight);

  return [
    [cos, sin, originX],
    [-sin, cos, originY],
  ];
}

/** World corners from center + size + Figma node.rotation. */
export function figmaCornersFromCenter(
  center: Vector2,
  width: number,
  height: number,
  rotationDegrees: number,
): Vector2[] {
  const localCorners = [
    { x: -width / 2, y: -height / 2 },
    { x: width / 2, y: -height / 2 },
    { x: width / 2, y: height / 2 },
    { x: -width / 2, y: height / 2 },
  ];

  return localCorners.map((local) => {
    const offset = transformLocalOffset(rotationDegrees, local);
    return { x: center.x + offset.x, y: center.y + offset.y };
  });
}
