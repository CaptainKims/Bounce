import type { Body, Polygon } from "planck";
import {
  colliderSpecFromRectangleSpec,
  maxCornerDistance,
  type RectangleColliderSpec,
} from "./collider-geometry";
import { fixtureVerticesToFrameSpace } from "../geometry/fixture-frame-space";
import type { ConvexFixture } from "../geometry/convex-fixture";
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
  return allFixtureRingsFromPlanckBody(body).reduce<Vector2[]>(
    (all, ring) => all.concat(ring),
    [],
  );
}

export function allFixtureRingsFromPlanckBody(body: Body): Vector2[][] {
  const rings: Vector2[][] = [];

  for (
    let fixture = body.getFixtureList();
    fixture;
    fixture = fixture.getNext() as typeof fixture
  ) {
    const shape = fixture.getShape();
    if (shape.getType() !== "polygon") {
      continue;
    }

    const polygon = shape as Polygon;
    const ring: Vector2[] = [];
    for (let i = 0; i < polygon.m_count; i += 1) {
      const local = polygon.m_vertices[i]!;
      const world = body.getWorldPoint(local);
      ring.push(planckPositionToFigma({ x: world.x, y: world.y }));
    }
    if (ring.length > 0) {
      rings.push(ring);
    }
  }

  return rings;
}

function maxRingSetDistance(figmaRings: Vector2[][], engineRings: Vector2[][]): number {
  if (figmaRings.length === 0 || engineRings.length === 0) {
    return Number.POSITIVE_INFINITY;
  }

  let max = 0;
  for (const figmaRing of figmaRings) {
    let best = Number.POSITIVE_INFINITY;
    for (const engineRing of engineRings) {
      best = Math.min(best, maxCornerDistance(figmaRing, engineRing));
    }
    max = Math.max(max, best);
  }
  return max;
}

export interface CompoundColliderDebugSnapshot {
  bodyId?: string;
  figmaNodeId?: string;
  fixtureCount: number;
  figmaRings: Vector2[][];
  engineRings: Vector2[][];
  maxCornerErrorPx: number;
  cornersMatch: boolean;
}

export function buildCompoundColliderDebugSnapshot(
  fixtures: readonly ConvexFixture[],
  center: Vector2,
  rotationDegrees: number,
  body: Body,
  ids?: { bodyId?: string; figmaNodeId?: string },
): CompoundColliderDebugSnapshot {
  const figmaRings = fixtureVerticesToFrameSpace(fixtures, center, rotationDegrees);
  const engineRings = allFixtureRingsFromPlanckBody(body);
  const maxCornerErrorPx = maxRingSetDistance(figmaRings, engineRings);

  return {
    bodyId: ids?.bodyId,
    figmaNodeId: ids?.figmaNodeId,
    fixtureCount: fixtures.length,
    figmaRings,
    engineRings,
    maxCornerErrorPx,
    cornersMatch: maxCornerErrorPx <= 1,
  };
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

export function formatCompoundColliderDebugSnapshot(
  snapshot: CompoundColliderDebugSnapshot,
): string {
  const formatCorner = (corner: Vector2) =>
    `(${corner.x.toFixed(1)}, ${corner.y.toFixed(1)})`;

  const lines = [
    snapshot.bodyId ? `body: ${snapshot.bodyId}` : undefined,
    `figmaNode: ${snapshot.figmaNodeId ?? "unknown"}`,
    `fixtures: ${snapshot.fixtureCount}`,
    `figma rings: ${snapshot.figmaRings.length}`,
    ...snapshot.figmaRings.map(
      (ring, index) =>
        `  ring ${index}: ${ring.map(formatCorner).join(", ")}`,
    ),
    `engine rings: ${snapshot.engineRings.length}`,
    `max corner error: ${snapshot.maxCornerErrorPx.toFixed(3)} px`,
    `corners match: ${snapshot.cornersMatch ? "yes" : "NO"}`,
  ].filter(Boolean);

  return lines.join("\n");
}
