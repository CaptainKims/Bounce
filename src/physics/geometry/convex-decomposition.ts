import type { ConvexFixture } from "./convex-fixture";
import {
  MAX_CONVEX_FIXTURE_VERTICES,
  MAX_FIXTURES_PER_BODY,
} from "./convex-fixture";
import type { Vector2 } from "../coordinates/types";
import { polygonArea, signedPolygonArea } from "./polygon-geometry";
import { simplifyConvexRing } from "./analytic-shape-geometry";

const MIN_AREA = 0.25;

function nearlyEqual(a: Vector2, b: Vector2, epsilon = 0.01): boolean {
  return Math.abs(a.x - b.x) <= epsilon && Math.abs(a.y - b.y) <= epsilon;
}

function cross(a: Vector2, b: Vector2, c: Vector2): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

export function isConvexPolygon(vertices: readonly Vector2[]): boolean {
  if (vertices.length < 3) {
    return false;
  }

  let sign = 0;
  for (let i = 0; i < vertices.length; i += 1) {
    const a = vertices[i]!;
    const b = vertices[(i + 1) % vertices.length]!;
    const c = vertices[(i + 2) % vertices.length]!;
    const value = cross(a, b, c);
    if (Math.abs(value) <= 1e-9) {
      continue;
    }
    if (sign === 0) {
      sign = Math.sign(value);
      continue;
    }
    if (Math.sign(value) !== sign) {
      return false;
    }
  }

  return true;
}

function ensureCounterClockwise(vertices: readonly Vector2[]): Vector2[] {
  if (signedPolygonArea(vertices) < 0) {
    return [...vertices].reverse();
  }
  return [...vertices];
}

function pointInTriangle(point: Vector2, a: Vector2, b: Vector2, c: Vector2): boolean {
  const ab = cross(a, b, point);
  const bc = cross(b, c, point);
  const ca = cross(c, a, point);
  const hasNegative = ab < -1e-9 || bc < -1e-9 || ca < -1e-9;
  const hasPositive = ab > 1e-9 || bc > 1e-9 || ca > 1e-9;
  return !(hasNegative && hasPositive);
}

/** Ear-clipping triangulation for a simple polygon. */
export function triangulatePolygon(vertices: readonly Vector2[]): Vector2[][] {
  const ring = ensureCounterClockwise(vertices);
  if (ring.length < 3) {
    return [];
  }
  if (ring.length === 3) {
    return [[ring[0]!, ring[1]!, ring[2]!]];
  }

  const remaining = [...ring];
  const triangles: Vector2[][] = [];
  let guard = 0;

  while (remaining.length > 3 && guard < remaining.length * remaining.length) {
    guard += 1;
    let clipped = false;

    for (let i = 0; i < remaining.length; i += 1) {
      const prev = remaining[(i - 1 + remaining.length) % remaining.length]!;
      const current = remaining[i]!;
      const next = remaining[(i + 1) % remaining.length]!;

      if (cross(prev, current, next) <= 1e-9) {
        continue;
      }

      let containsPoint = false;
      for (let j = 0; j < remaining.length; j += 1) {
        if (j === i || j === (i - 1 + remaining.length) % remaining.length || j === (i + 1) % remaining.length) {
          continue;
        }
        if (pointInTriangle(remaining[j]!, prev, current, next)) {
          containsPoint = true;
          break;
        }
      }

      if (containsPoint) {
        continue;
      }

      triangles.push([prev, current, next]);
      remaining.splice(i, 1);
      clipped = true;
      break;
    }

    if (!clipped) {
      break;
    }
  }

  if (remaining.length === 3) {
    triangles.push([remaining[0]!, remaining[1]!, remaining[2]!]);
  }

  return triangles;
}

export function convexHull(points: readonly Vector2[]): Vector2[] {
  if (points.length <= 3) {
    return [...points];
  }

  const sorted = [...points].sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  const lower: Vector2[] = [];
  for (const point of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, point) <= 0) {
      lower.pop();
    }
    lower.push(point);
  }

  const upper: Vector2[] = [];
  for (let i = sorted.length - 1; i >= 0; i -= 1) {
    const point = sorted[i]!;
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, point) <= 0) {
      upper.pop();
    }
    upper.push(point);
  }

  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

function sampleRingEvenly(vertices: readonly Vector2[], targetCount: number): Vector2[] {
  if (vertices.length <= targetCount) {
    return [...vertices];
  }

  const step = vertices.length / targetCount;
  const sampled: Vector2[] = [];
  for (let i = 0; i < targetCount; i += 1) {
    sampled.push(vertices[Math.floor(i * step)]!);
  }
  return sampled;
}

function triangleFixtures(triangles: readonly Vector2[][]): ConvexFixture[] {
  return triangles.map((triangle) => ({ localVertices: triangle }));
}

/** Decomposes one outline ring into convex fixtures within Planck limits. */
export function decomposeOutlineToConvexFixtures(
  outline: readonly Vector2[],
  maxFixtures = MAX_FIXTURES_PER_BODY,
  maxVertices = MAX_CONVEX_FIXTURE_VERTICES,
): ConvexFixture[] {
  if (outline.length < 3 || polygonArea(outline) < MIN_AREA) {
    throw new Error("Outline has insufficient area for a physics collider.");
  }

  let working = ensureCounterClockwise(outline);

  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (isConvexPolygon(working) && working.length <= maxVertices) {
      return [{ localVertices: simplifyConvexRing(working, maxVertices) }];
    }

    if (isConvexPolygon(working) && working.length > maxVertices) {
      working = sampleRingEvenly(working, maxVertices);
      continue;
    }

    const triangles = triangulatePolygon(working);
    if (triangles.length === 0) {
      break;
    }

    if (triangles.length <= maxFixtures) {
      return triangleFixtures(triangles);
    }

    const targetVertices = Math.max(6, Math.floor(working.length * 0.75));
    working = sampleRingEvenly(working, targetVertices);
  }

  const hull = convexHull(working);
  if (hull.length < 3 || polygonArea(hull) < MIN_AREA) {
    throw new Error("Could not decompose outline into convex fixtures.");
  }

  return [{ localVertices: simplifyConvexRing(hull, maxVertices) }];
}

/** Decomposes multiple closed rings into node-local convex fixtures. */
export function decomposeRingsToConvexFixtures(
  rings: readonly Vector2[][],
): ConvexFixture[] {
  const fixtures: ConvexFixture[] = [];

  for (const ring of rings) {
    const pieces = decomposeOutlineToConvexFixtures(ring);
    fixtures.push(...pieces);
  }

  if (fixtures.length === 0) {
    throw new Error("No convex fixtures were produced from vector outlines.");
  }

  if (fixtures.length > MAX_FIXTURES_PER_BODY) {
    throw new Error(
      `Vector outline produced ${fixtures.length} fixtures (limit ${MAX_FIXTURES_PER_BODY}).`,
    );
  }

  for (const [index, fixture] of fixtures.entries()) {
    if (fixture.localVertices.length < 3) {
      throw new Error(`Fixture ${index} has fewer than 3 vertices.`);
    }
    if (fixture.localVertices.length > MAX_CONVEX_FIXTURE_VERTICES) {
      throw new Error(
        `Fixture ${index} exceeds the ${MAX_CONVEX_FIXTURE_VERTICES}-vertex limit.`,
      );
    }
    for (let i = 0; i < fixture.localVertices.length; i += 1) {
      const current = fixture.localVertices[i]!;
      const next = fixture.localVertices[(i + 1) % fixture.localVertices.length]!;
      if (nearlyEqual(current, next)) {
        throw new Error(`Fixture ${index} contains duplicate consecutive vertices.`);
      }
    }
  }

  return fixtures;
}
