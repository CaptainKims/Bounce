import type { ConvexFixture } from "./convex-fixture";
import type { Vector2 } from "../coordinates/types";

const MIN_STROKE_WEIGHT = 0.5;

export function resolveStrokeWeight(strokeWeight: number): number {
  if (!Number.isFinite(strokeWeight) || strokeWeight <= 0) {
    throw new Error("Line colliders require a visible stroke weight greater than zero.");
  }
  return Math.max(strokeWeight, MIN_STROKE_WEIGHT);
}

/** Builds a convex quad collider for a straight segment with uniform stroke width. */
export function convexFixtureFromLineSegment(
  start: Vector2,
  end: Vector2,
  strokeWeight: number,
): ConvexFixture {
  const weight = resolveStrokeWeight(strokeWeight);
  const half = weight / 2;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);

  if (length <= 1e-6) {
    return {
      localVertices: [
        { x: start.x - half, y: start.y - half },
        { x: start.x + half, y: start.y - half },
        { x: start.x + half, y: start.y + half },
        { x: start.x - half, y: start.y + half },
      ],
    };
  }

  const nx = (-dy / length) * half;
  const ny = (dx / length) * half;

  return {
    localVertices: [
      { x: start.x + nx, y: start.y + ny },
      { x: end.x + nx, y: end.y + ny },
      { x: end.x - nx, y: end.y - ny },
      { x: start.x - nx, y: start.y - ny },
    ],
  };
}

/** Figma line nodes span horizontally in local space from (0, 0) to (width, 0). */
export function convexFixtureFromFigmaLineNode(
  width: number,
  strokeWeight: number,
): ConvexFixture {
  if (width <= 0) {
    throw new Error("Line length must be greater than zero.");
  }

  return convexFixtureFromLineSegment(
    { x: 0, y: 0 },
    { x: width, y: 0 },
    strokeWeight,
  );
}

export function boundsFromFixtures(fixtures: readonly ConvexFixture[]): {
  minX: number;
  minY: number;
  width: number;
  height: number;
} {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const fixture of fixtures) {
    for (const vertex of fixture.localVertices) {
      minX = Math.min(minX, vertex.x);
      minY = Math.min(minY, vertex.y);
      maxX = Math.max(maxX, vertex.x);
      maxY = Math.max(maxY, vertex.y);
    }
  }

  if (!Number.isFinite(minX)) {
    return { minX: 0, minY: 0, width: 0, height: 0 };
  }

  return {
    minX,
    minY,
    width: maxX - minX,
    height: maxY - minY,
  };
}
