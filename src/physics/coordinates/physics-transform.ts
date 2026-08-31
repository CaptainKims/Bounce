import type { FigmaNodeGeometry, Transform2D, Vector2 } from "./types";
import {
  centerToTopLeft,
  degreesToRadians,
  figmaRotationToMatterAngle,
  matterAngleToContinuousFigmaDegrees,
  topLeftToCenter,
  transformOriginFromCenter,
} from "./coordinate-converter";

/**
 * Physics representation of a rectangular Figma node in frame-local space.
 * Center + size + rotation — single source of truth for the simulation layer.
 */
export interface PhysicsTransform {
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  /** Continuous rotation in degrees. */
  rotationDegrees: number;
}

export function figmaNodeToPhysicsTransform(
  geometry: FigmaNodeGeometry,
): PhysicsTransform {
  return {
    centerX: geometry.center.x,
    centerY: geometry.center.y,
    width: geometry.size.width,
    height: geometry.size.height,
    rotationDegrees: geometry.rotationDegrees,
  };
}

export function physicsTransformFromCenter(
  center: Vector2,
  width: number,
  height: number,
  rotationDegrees: number,
): PhysicsTransform {
  return {
    centerX: center.x,
    centerY: center.y,
    width,
    height,
    rotationDegrees,
  };
}

/** Figma relativeTransform translation (transform origin / top-left offset). */
export function physicsTransformToFigmaOrigin(
  transform: PhysicsTransform,
): Vector2 {
  return transformOriginFromCenter(
    { x: transform.centerX, y: transform.centerY },
    transform.width,
    transform.height,
    transform.rotationDegrees,
  );
}

export function physicsTransformToTransform2D(
  transform: PhysicsTransform,
): Transform2D {
  return {
    x: transform.centerX,
    y: transform.centerY,
    rotation: transform.rotationDegrees,
  };
}

export function transform2DToPhysicsTransform(
  transform: Transform2D,
  width: number,
  height: number,
): PhysicsTransform {
  return physicsTransformFromCenter(
    { x: transform.x, y: transform.y },
    width,
    height,
    transform.rotation,
  );
}

/** Round-trip: center → top-left → center. */
export function physicsTransformToTopLeft(
  transform: PhysicsTransform,
): Vector2 {
  return centerToTopLeft(
    { x: transform.centerX, y: transform.centerY },
    transform.width,
    transform.height,
  );
}

export function topLeftToPhysicsTransform(
  topLeft: Vector2,
  width: number,
  height: number,
  rotationDegrees: number,
): PhysicsTransform {
  const center = topLeftToCenter(topLeft, width, height);
  return physicsTransformFromCenter(center, width, height, rotationDegrees);
}

export function physicsTransformToMatterAngle(
  transform: PhysicsTransform,
): number {
  return figmaRotationToMatterAngle(transform.rotationDegrees);
}

export function matterRadiansToPhysicsRotation(radians: number): number {
  return matterAngleToContinuousFigmaDegrees(radians);
}

export { degreesToRadians };
