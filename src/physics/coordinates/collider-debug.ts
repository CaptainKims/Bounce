import type { Body, Polygon } from "planck";
import {
  colliderSpecFromRectangleSpec,
  maxCornerDistance,
  type RectangleColliderSpec,
} from "./collider-geometry";
import { planckPositionToFigma } from "./planck-transform";
import type { FigmaNodeGeometry, Vector2 } from "./types";

export interface ColliderDebugSnapshot {
  bodyId?: string;
  figmaNodeId?: string;
  figma: {
    center: Vector2;
    width: number;
    height: number;
    rotationDegrees: number;
    corners: Vector2[];
  };
  engine: {
    center: Vector2;
    width: number;
    height: number;
    rotationDegrees: number;
    corners: Vector2[];
  };
  maxCornerErrorPx: number;
  cornersMatch: boolean;
}

export function cornersFromPlanckBody(body: Body): Vector2[] {
  const fixture = body.getFixtureList();
  if (!fixture) {
    return [];
  }

  const shape = fixture.getShape();
  if (shape.getType() !== "polygon") {
    return [];
  }

  const polygon = shape as Polygon;
  const corners: Vector2[] = [];
  for (let i = 0; i < polygon.m_count; i += 1) {
    const local = polygon.m_vertices[i]!;
    const world = body.getWorldPoint(local);
    corners.push(planckPositionToFigma({ x: world.x, y: world.y }));
  }

  return corners;
}

export function planckBodyRotationDegrees(body: Body): number {
  return (body.getAngle() * 180) / Math.PI;
}

export function buildColliderDebugSnapshot(
  geometry: FigmaNodeGeometry,
  body: Body,
  ids?: { bodyId?: string; figmaNodeId?: string },
): ColliderDebugSnapshot {
  const spec: RectangleColliderSpec = {
    centerX: geometry.center.x,
    centerY: geometry.center.y,
    width: geometry.size.width,
    height: geometry.size.height,
    rotationDegrees: geometry.rotationDegrees,
  };
  const figmaCollider = colliderSpecFromRectangleSpec(spec);
  const engineCorners = cornersFromPlanckBody(body);
  const position = planckPositionToFigma(body.getPosition());
  const maxCornerErrorPx = maxCornerDistance(
    figmaCollider.corners,
    engineCorners,
  );

  return {
    bodyId: ids?.bodyId,
    figmaNodeId: ids?.figmaNodeId ?? geometry.figmaNodeId,
    figma: {
      center: figmaCollider.center,
      width: figmaCollider.width,
      height: figmaCollider.height,
      rotationDegrees: figmaCollider.rotationDegrees,
      corners: figmaCollider.corners,
    },
    engine: {
      center: position,
      width: geometry.size.width,
      height: geometry.size.height,
      rotationDegrees: planckBodyRotationDegrees(body),
      corners: engineCorners,
    },
    maxCornerErrorPx,
    cornersMatch: maxCornerErrorPx <= 1,
  };
}

export function formatColliderDebugSnapshot(snapshot: ColliderDebugSnapshot): string {
  const formatCorner = (corner: Vector2) =>
    `(${corner.x.toFixed(1)}, ${corner.y.toFixed(1)})`;

  const lines = [
    snapshot.bodyId ? `body: ${snapshot.bodyId}` : undefined,
    `figmaNode: ${snapshot.figmaNodeId ?? "unknown"}`,
    "Figma geometry:",
    `  center: ${formatCorner(snapshot.figma.center)}`,
    `  size: ${snapshot.figma.width.toFixed(1)} x ${snapshot.figma.height.toFixed(1)}`,
    `  rotation: ${snapshot.figma.rotationDegrees.toFixed(2)}°`,
    `  corners: ${snapshot.figma.corners.map(formatCorner).join(", ")}`,
    "Engine geometry:",
    `  center: ${formatCorner(snapshot.engine.center)}`,
    `  size: ${snapshot.engine.width.toFixed(1)} x ${snapshot.engine.height.toFixed(1)}`,
    `  rotation: ${snapshot.engine.rotationDegrees.toFixed(2)}°`,
    `  corners: ${snapshot.engine.corners.map(formatCorner).join(", ")}`,
    `max corner error: ${snapshot.maxCornerErrorPx.toFixed(3)} px`,
    `corners match: ${snapshot.cornersMatch ? "yes" : "NO"}`,
  ].filter(Boolean);

  return lines.join("\n");
}
