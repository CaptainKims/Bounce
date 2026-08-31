import type { ConvexFixture } from "./convex-fixture";
import type { Vector2 } from "../coordinates/types";

/** Signed polygon area (positive when vertices are counter-clockwise). */
export function signedPolygonArea(vertices: readonly Vector2[]): number {
  if (vertices.length < 3) {
    return 0;
  }

  let sum = 0;
  for (let i = 0; i < vertices.length; i += 1) {
    const current = vertices[i]!;
    const next = vertices[(i + 1) % vertices.length]!;
    sum += current.x * next.y - next.x * current.y;
  }

  return sum / 2;
}

export function polygonArea(vertices: readonly Vector2[]): number {
  return Math.abs(signedPolygonArea(vertices));
}

/** Centroid of a simple polygon in the same coordinate space as vertices. */
export function polygonCentroid(vertices: readonly Vector2[]): Vector2 {
  const area = signedPolygonArea(vertices);
  if (vertices.length < 3 || Math.abs(area) < 1e-9) {
    return { x: 0, y: 0 };
  }

  let cx = 0;
  let cy = 0;
  for (let i = 0; i < vertices.length; i += 1) {
    const current = vertices[i]!;
    const next = vertices[(i + 1) % vertices.length]!;
    const cross = current.x * next.y - next.x * current.y;
    cx += (current.x + next.x) * cross;
    cy += (current.y + next.y) * cross;
  }

  const factor = 1 / (6 * area);
  return { x: cx * factor, y: cy * factor };
}

export function totalFixtureArea(fixtures: readonly ConvexFixture[]): number {
  return fixtures.reduce(
    (sum, fixture) => sum + polygonArea(fixture.localVertices),
    0,
  );
}

/** Area-weighted centroid across convex fixture pieces. */
export function compoundFixtureCentroid(
  fixtures: readonly ConvexFixture[],
): Vector2 {
  let totalArea = 0;
  let cx = 0;
  let cy = 0;

  for (const fixture of fixtures) {
    const area = polygonArea(fixture.localVertices);
    if (area <= 0) {
      continue;
    }
    const centroid = polygonCentroid(fixture.localVertices);
    totalArea += area;
    cx += centroid.x * area;
    cy += centroid.y * area;
  }

  if (totalArea <= 0) {
    return { x: 0, y: 0 };
  }

  return { x: cx / totalArea, y: cy / totalArea };
}

/** Uniform density so fixture masses sum to the requested body mass. */
export function uniformFixtureDensity(
  mass: number,
  fixtures: readonly ConvexFixture[],
): number {
  const area = totalFixtureArea(fixtures);
  if (area <= 0) {
    throw new Error("Cannot compute fixture density for zero-area polygon body.");
  }
  return mass / area;
}

export function translateVertices(
  vertices: readonly Vector2[],
  offset: Vector2,
): Vector2[] {
  return vertices.map((vertex) => ({
    x: vertex.x + offset.x,
    y: vertex.y + offset.y,
  }));
}

/** Shifts fixtures so the compound centroid sits at the local origin. */
export function centerFixturesAtOrigin(
  fixtures: readonly ConvexFixture[],
): ConvexFixture[] {
  const centroid = compoundFixtureCentroid(fixtures);
  return fixtures.map((fixture) => ({
    localVertices: translateVertices(fixture.localVertices, {
      x: -centroid.x,
      y: -centroid.y,
    }),
  }));
}
