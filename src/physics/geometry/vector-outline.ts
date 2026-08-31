import type { Vector2 } from "../coordinates/types";
import { polygonArea } from "./polygon-geometry";
import { flattenPathToSubpaths, parseSvgPath } from "./svg-path-parser";

export interface VectorPathLike {
  windingRule: string;
  data: string;
}

const MIN_RING_AREA = 0.25;

function nearlyEqual(a: Vector2, b: Vector2, epsilon = 0.01): boolean {
  return Math.abs(a.x - b.x) <= epsilon && Math.abs(a.y - b.y) <= epsilon;
}

function removeColinearPoints(vertices: readonly Vector2[]): Vector2[] {
  if (vertices.length <= 3) {
    return [...vertices];
  }

  const cleaned: Vector2[] = [];
  for (let i = 0; i < vertices.length; i += 1) {
    const prev = vertices[(i - 1 + vertices.length) % vertices.length]!;
    const current = vertices[i]!;
    const next = vertices[(i + 1) % vertices.length]!;
    const cross =
      (current.x - prev.x) * (next.y - prev.y) -
      (current.y - prev.y) * (next.x - prev.x);
    if (Math.abs(cross) > 1e-6) {
      cleaned.push(current);
    }
  }

  return cleaned.length >= 3 ? cleaned : [...vertices];
}

function closeRing(points: readonly Vector2[]): Vector2[] | null {
  if (points.length < 3) {
    return null;
  }

  const deduped: Vector2[] = [];
  for (const point of points) {
    const last = deduped.length > 0 ? deduped[deduped.length - 1] : undefined;
    if (!last || !nearlyEqual(last, point)) {
      deduped.push(point);
    }
  }

  if (
    deduped.length >= 2 &&
    nearlyEqual(deduped[0]!, deduped[deduped.length - 1]!)
  ) {
    deduped.pop();
  }

  const cleaned = removeColinearPoints(deduped);
  if (cleaned.length < 3 || polygonArea(cleaned) < MIN_RING_AREA) {
    return null;
  }

  return cleaned;
}

/** Extracts closed filled rings from Figma vectorPaths. Skips open/stroke-only paths. */
export function closedRingsFromVectorPaths(
  paths: readonly VectorPathLike[],
): Vector2[][] {
  const rings: Vector2[][] = [];

  for (const path of paths) {
    if (path.windingRule === "NONE" || !path.data.trim()) {
      continue;
    }

    const subpaths = flattenPathToSubpaths(parseSvgPath(path.data));
    for (const subpath of subpaths) {
      const ring = closeRing(subpath);
      if (ring) {
        rings.push(ring);
      }
    }
  }

  return rings;
}
