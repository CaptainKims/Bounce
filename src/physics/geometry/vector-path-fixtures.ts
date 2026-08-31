import type { ConvexFixture } from "./convex-fixture";
import { decomposeRingsToConvexFixtures } from "./convex-decomposition";
import { closedRingsFromVectorPaths, type VectorPathLike } from "./vector-outline";

/** Builds node-local convex fixtures from Figma vectorPaths. */
export function convexFixturesFromVectorPaths(
  paths: readonly VectorPathLike[],
): ConvexFixture[] {
  const rings = closedRingsFromVectorPaths(paths);
  if (rings.length === 0) {
    throw new Error(
      "Vector path has no filled closed outline. Open stroke-only paths are not supported yet.",
    );
  }

  return decomposeRingsToConvexFixtures(rings);
}
