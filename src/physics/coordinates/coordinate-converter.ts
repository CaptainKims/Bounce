import type { Transform2D, Vector2 } from "./types";
import {
  figmaCenterFromOrigin,
  figmaOriginFromCenter,
} from "./figma-transform";
import {
  planckRadiansToFigmaRotationDegrees,
  figmaRotationDegreesToPlanckRadians,
} from "./planck-transform";

export {
  figmaGravityToEngine,
  effectiveAccelerationPxPerSec2,
  GRAVITY_UNITS_TO_PX_PER_SEC2,
  MATTER_GRAVITY_SCALE,
} from "./gravity-config";

export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function radiansToDegrees(radians: number): number {
  return (radians * 180) / Math.PI;
}

export function topLeftToCenter(
  topLeft: Vector2,
  width: number,
  height: number,
): Vector2 {
  return {
    x: topLeft.x + width / 2,
    y: topLeft.y + height / 2,
  };
}

export function centerToTopLeft(
  center: Vector2,
  width: number,
  height: number,
): Vector2 {
  return {
    x: center.x - width / 2,
    y: center.y - height / 2,
  };
}

/** Figma CW degrees → engine radians (Planck CCW in Y-up internal space). */
export function figmaRotationToEngineAngle(degrees: number): number {
  return figmaRotationDegreesToPlanckRadians(degrees);
}

/** Engine radians → continuous Figma node.rotation degrees. */
export function engineAngleToFigmaRotationDegrees(radians: number): number {
  return planckRadiansToFigmaRotationDegrees(radians);
}

/** @deprecated Use {@link figmaRotationToEngineAngle}. Matter-only identity mapping. */
export function figmaRotationToMatterAngle(degrees: number): number {
  return degreesToRadians(degrees);
}

/** @deprecated Use {@link engineAngleToFigmaRotationDegrees}. Matter-only identity mapping. */
export function matterAngleToContinuousFigmaDegrees(radians: number): number {
  return radiansToDegrees(radians);
}

export function matterBodyToTransform(
  centerX: number,
  centerY: number,
  rotationRadians: number,
): Transform2D {
  return {
    x: centerX,
    y: centerY,
    rotation: matterAngleToContinuousFigmaDegrees(rotationRadians),
  };
}

/** Display-only — wraps to [-180°, +180°]. Do not use for simulation or bake. */
export function matterAngleToFigmaRotation(radians: number): number {
  return normalizeAngleDegrees(matterAngleToContinuousFigmaDegrees(radians));
}

/** Inverse of transformOriginFromCenter — recovers center from Figma translation + rotation. */
export function centerFromTransformOrigin(
  origin: Vector2,
  width: number,
  height: number,
  rotationDegrees: number,
): Vector2 {
  return figmaCenterFromOrigin(origin, width, height, rotationDegrees);
}

/**
 * Converts simulated center + rotation into Figma transform-origin offsets.
 * Motion TRANSLATION_X/Y animate the relativeTransform translation, not center position.
 */
export function transformOriginFromCenter(
  center: Vector2,
  width: number,
  height: number,
  rotationDegrees: number,
): Vector2 {
  return figmaOriginFromCenter(center, width, height, rotationDegrees);
}

export function normalizeAngleDegrees(degrees: number): number {
  let angle = degrees % 360;
  if (angle > 180) {
    angle -= 360;
  }
  if (angle <= -180) {
    angle += 360;
  }
  return angle;
}
