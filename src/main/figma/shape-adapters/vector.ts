import {
  MAX_CONVEX_FIXTURE_VERTICES,
  MAX_FIXTURES_PER_BODY,
} from "../../../physics/geometry/convex-fixture";
import { bodyFixturesFromNodeLocalPieces } from "../../../physics/geometry/fixture-builder";
import { convexFixturesFromVectorPaths } from "../../../physics/geometry/vector-path-fixtures";
import type { ConvexFixture } from "../../../physics/geometry/convex-fixture";
import type { Vector2 } from "../../../physics/coordinates/types";

export interface PolygonColliderResult {
  center: Vector2;
  fixtures: ConvexFixture[];
}

function nodeLocalPiecesFromVectorLike(node: VectorNode): ConvexFixture[] {
  try {
    return convexFixturesFromVectorPaths(node.vectorPaths);
  } catch (fillError) {
    if (node.strokeGeometry.length > 0) {
      return convexFixturesFromVectorPaths(node.strokeGeometry);
    }
    throw fillError;
  }
}

function assertFixtureLimits(fixtures: readonly ConvexFixture[], label: string): void {
  if (fixtures.length === 0) {
    throw new Error(`${label} produced no convex fixtures.`);
  }
  if (fixtures.length > MAX_FIXTURES_PER_BODY) {
    throw new Error(
      `${label} produced ${fixtures.length} fixtures (limit ${MAX_FIXTURES_PER_BODY}).`,
    );
  }

  for (const [index, fixture] of fixtures.entries()) {
    if (fixture.localVertices.length < 3) {
      throw new Error(`${label} fixture ${index} has fewer than 3 vertices.`);
    }
    if (fixture.localVertices.length > MAX_CONVEX_FIXTURE_VERTICES) {
      throw new Error(
        `${label} fixture ${index} exceeds the ${MAX_CONVEX_FIXTURE_VERTICES}-vertex limit.`,
      );
    }
  }
}

function readVectorLikeNodeFixtures(
  node: VectorNode,
  transform: Transform,
  label: string,
): PolygonColliderResult {
  const nodeLocalPieces = nodeLocalPiecesFromVectorLike(node);
  const built = bodyFixturesFromNodeLocalPieces(transform, nodeLocalPieces);
  assertFixtureLimits(built.fixtures, label);
  return built;
}

export function readVectorNodeFixtures(
  node: VectorNode,
  transform: Transform = node.relativeTransform,
): PolygonColliderResult {
  return readVectorLikeNodeFixtures(node, transform, `"${node.name}" vector`);
}

/**
 * Resolves a boolean operation outline by flattening a temporary clone.
 * The original node is left untouched.
 */
export function readBooleanOperationNodeFixtures(
  node: BooleanOperationNode,
  transform: Transform = node.relativeTransform,
): PolygonColliderResult {
  const nodeName = node.name;
  const parent = node.parent;
  if (!parent || !("appendChild" in parent)) {
    throw new Error(`"${nodeName}" must be parented before reading boolean geometry.`);
  }

  const clone = node.clone();
  parent.appendChild(clone);
  const flattened = figma.flatten([clone], parent);

  try {
    return readVectorLikeNodeFixtures(
      flattened,
      transform,
      `"${nodeName}" boolean`,
    );
  } finally {
    flattened.remove();
  }
}
