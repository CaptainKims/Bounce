import type { ConvexFixture } from "./convex-fixture";
import type { Vector2 } from "../coordinates/types";

/** Regular n-gon inscribed in the node bounding box (node-local space). */
export function regularPolygonVerticesLocal(
  width: number,
  height: number,
  pointCount: number,
): Vector2[] {
  const cx = width / 2;
  const cy = height / 2;
  const rx = width / 2;
  const ry = height / 2;
  const vertices: Vector2[] = [];

  for (let i = 0; i < pointCount; i += 1) {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / pointCount;
    vertices.push({
      x: cx + Math.cos(angle) * rx,
      y: cy + Math.sin(angle) * ry,
    });
  }

  return vertices;
}

/** Star outline with alternating outer/inner points in node-local space. */
export function starOutlineVerticesLocal(
  width: number,
  height: number,
  pointCount: number,
  innerRadius: number,
): Vector2[] {
  const cx = width / 2;
  const cy = height / 2;
  const outerRx = width / 2;
  const outerRy = height / 2;
  const clampedInner = Math.min(1, Math.max(0, innerRadius));
  const vertices: Vector2[] = [];

  for (let i = 0; i < pointCount * 2; i += 1) {
    const angle = -Math.PI / 2 + (Math.PI * i) / pointCount;
    const isOuter = i % 2 === 0;
    const rx = isOuter ? outerRx : outerRx * clampedInner;
    const ry = isOuter ? outerRy : outerRy * clampedInner;
    vertices.push({
      x: cx + Math.cos(angle) * rx,
      y: cy + Math.sin(angle) * ry,
    });
  }

  return vertices;
}

/** Reduces a convex ring to at most maxVertices evenly sampled points. */
export function simplifyConvexRing(
  vertices: readonly Vector2[],
  maxVertices: number,
): Vector2[] {
  if (vertices.length <= maxVertices) {
    return [...vertices];
  }

  const step = vertices.length / maxVertices;
  const simplified: Vector2[] = [];
  for (let i = 0; i < maxVertices; i += 1) {
    simplified.push(vertices[Math.floor(i * step)]!);
  }
  return simplified;
}

/**
 * Decomposes a star outline into convex spike quads.
 * Expects alternating outer/inner vertices (2 * pointCount total).
 */
export function decomposeStarOutlineToSpikeQuads(
  outline: readonly Vector2[],
): ConvexFixture[] {
  if (outline.length < 6 || outline.length % 2 !== 0) {
    throw new Error("Star outline must contain an even number of vertices (>= 6).");
  }

  const spikeCount = outline.length / 2;
  const fixtures: ConvexFixture[] = [];

  for (let i = 0; i < spikeCount; i += 1) {
    const outerStart = outline[i * 2]!;
    const innerStart = outline[i * 2 + 1]!;
    const outerEnd = outline[((i * 2 + 2) % outline.length)]!;
    const innerEnd = outline[((i * 2 + 3) % outline.length)]!;

    fixtures.push({
      localVertices: [outerStart, innerStart, innerEnd, outerEnd],
    });
  }

  return fixtures;
}
