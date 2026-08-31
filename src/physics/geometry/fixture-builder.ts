import { transformLocalPoint } from "../coordinates/figma-transform";
import type { ConvexFixture } from "./convex-fixture";
import { compoundFixtureCentroid } from "./polygon-geometry";
import type { Vector2 } from "../coordinates/types";

/** Converts node-local convex pieces into body-local fixtures and a frame center. */
export function bodyFixturesFromNodeLocalPieces(
  transform: Transform,
  nodeLocalPieces: readonly ConvexFixture[],
): { center: Vector2; fixtures: ConvexFixture[] } {
  const framePieces = nodeLocalPieces.map((piece) => ({
    localVertices: piece.localVertices.map((vertex) =>
      transformLocalPoint(transform, vertex),
    ),
  }));

  const centroid = compoundFixtureCentroid(framePieces);
  const fixtures = framePieces.map((piece) => ({
    localVertices: piece.localVertices.map((vertex) => ({
      x: vertex.x - centroid.x,
      y: vertex.y - centroid.y,
    })),
  }));

  return { center: centroid, fixtures };
}
