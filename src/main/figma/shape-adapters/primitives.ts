import {
  MAX_CONVEX_FIXTURE_VERTICES,
  MAX_FIXTURES_PER_BODY,
} from "../../../physics/geometry/convex-fixture";
import {
  decomposeStarOutlineToSpikeQuads,
  regularPolygonVerticesLocal,
  simplifyConvexRing,
  starOutlineVerticesLocal,
} from "../../../physics/geometry/analytic-shape-geometry";
import { bodyFixturesFromNodeLocalPieces } from "../../../physics/geometry/fixture-builder";
import type { ConvexFixture } from "../../../physics/geometry/convex-fixture";
import type { Vector2 } from "../../../physics/coordinates/types";

export interface PolygonColliderResult {
  center: Vector2;
  fixtures: ConvexFixture[];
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

export function readPolygonNodeFixtures(
  node: PolygonNode,
  transform: Transform = node.relativeTransform,
): PolygonColliderResult {
  const pointCount = Math.max(3, Math.round(node.pointCount));
  const outline = regularPolygonVerticesLocal(node.width, node.height, pointCount);
  const simplified = simplifyConvexRing(outline, MAX_CONVEX_FIXTURE_VERTICES);
  const nodeLocalPieces: ConvexFixture[] = [{ localVertices: simplified }];

  const built = bodyFixturesFromNodeLocalPieces(transform, nodeLocalPieces);
  assertFixtureLimits(built.fixtures, `"${node.name}" polygon`);
  return built;
}

export function readStarNodeFixtures(
  node: StarNode,
  transform: Transform = node.relativeTransform,
): PolygonColliderResult {
  const pointCount = Math.max(3, Math.round(node.pointCount));
  if (pointCount > MAX_FIXTURES_PER_BODY) {
    throw new Error(
      `"${node.name}" has ${pointCount} star spikes (limit ${MAX_FIXTURES_PER_BODY}).`,
    );
  }

  const outline = starOutlineVerticesLocal(
    node.width,
    node.height,
    pointCount,
    node.innerRadius,
  );
  const nodeLocalPieces = decomposeStarOutlineToSpikeQuads(outline);
  const built = bodyFixturesFromNodeLocalPieces(transform, nodeLocalPieces);
  assertFixtureLimits(built.fixtures, `"${node.name}" star`);
  return built;
}
