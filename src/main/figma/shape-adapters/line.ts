import {
  MAX_CONVEX_FIXTURE_VERTICES,
  MAX_FIXTURES_PER_BODY,
} from "../../../physics/geometry/convex-fixture";
import { bodyFixturesFromNodeLocalPieces } from "../../../physics/geometry/fixture-builder";
import {
  boundsFromFixtures,
  convexFixtureFromFigmaLineNode,
  resolveStrokeWeight,
} from "../../../physics/geometry/line-stroke-geometry";
import { convexFixturesFromVectorPaths } from "../../../physics/geometry/vector-path-fixtures";
import type { ConvexFixture } from "../../../physics/geometry/convex-fixture";
import type { Vector2 } from "../../../physics/coordinates/types";

export interface LineFixtureReadResult {
  center: Vector2;
  fixtures: ConvexFixture[];
  width: number;
  height: number;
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

function readNumericStrokeWeight(
  strokeWeight: LineNode["strokeWeight"],
  label: string,
): number {
  if (typeof strokeWeight !== "number") {
    throw new Error(`${label} uses mixed stroke weights, which are not supported yet.`);
  }
  return resolveStrokeWeight(strokeWeight);
}

function nodeLocalPiecesFromLineNode(node: LineNode): ConvexFixture[] {
  const label = `"${node.name}" line`;
  const strokeWeight = readNumericStrokeWeight(node.strokeWeight, label);

  if (node.strokeGeometry.length > 0) {
    try {
      return convexFixturesFromVectorPaths(node.strokeGeometry);
    } catch {
      // Fall back to the analytic segment collider when stroke geometry is unusable.
    }
  }

  return [convexFixtureFromFigmaLineNode(node.width, strokeWeight)];
}

export function readLineNodeFixtures(
  node: LineNode,
  transform: Transform = node.relativeTransform,
): LineFixtureReadResult {
  const nodeLocalPieces = nodeLocalPiecesFromLineNode(node);
  const bounds = boundsFromFixtures(nodeLocalPieces);
  const built = bodyFixturesFromNodeLocalPieces(transform, nodeLocalPieces);
  assertFixtureLimits(built.fixtures, `"${node.name}" line`);

  return {
    center: built.center,
    fixtures: built.fixtures,
    width: bounds.width,
    height: Math.max(bounds.height, readNumericStrokeWeight(node.strokeWeight, `"${node.name}" line`)),
  };
}
