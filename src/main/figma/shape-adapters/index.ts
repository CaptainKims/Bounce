import { figmaRotationFromTransform } from "../../../physics/coordinates/figma-transform";
import type { Vector2 } from "../../../physics/coordinates/types";
import type { ConvexFixture } from "../../../physics/geometry/convex-fixture";
import { readPolygonNodeFixtures, readStarNodeFixtures } from "./primitives";

export type SupportedFigmaShapeType =
  | "RECTANGLE"
  | "ELLIPSE"
  | "POLYGON"
  | "STAR";

export interface PolygonFixtureReadResult {
  center: Vector2;
  fixtures: ConvexFixture[];
  width: number;
  height: number;
  rotationDegrees: number;
}

export function readPolygonFixturesFromNode(
  node: SceneNode,
  figmaType: string | undefined,
  transform?: Transform,
): PolygonFixtureReadResult | null {
  const resolvedType = figmaType ?? node.type;
  const nodeTransform =
    transform ?? ("relativeTransform" in node ? node.relativeTransform : undefined);

  if (!nodeTransform) {
    return null;
  }

  if (resolvedType === "POLYGON" && node.type === "POLYGON") {
    const collider = readPolygonNodeFixtures(node, nodeTransform);
    return {
      ...collider,
      width: node.width,
      height: node.height,
      rotationDegrees: figmaRotationFromTransform(nodeTransform),
    };
  }

  if (resolvedType === "STAR" && node.type === "STAR") {
    const collider = readStarNodeFixtures(node, nodeTransform);
    return {
      ...collider,
      width: node.width,
      height: node.height,
      rotationDegrees: figmaRotationFromTransform(nodeTransform),
    };
  }

  return null;
}

export { readPolygonNodeFixtures, readStarNodeFixtures } from "./primitives";
