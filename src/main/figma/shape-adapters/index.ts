import { figmaRotationFromTransform } from "../../../physics/coordinates/figma-transform";
import type { Vector2 } from "../../../physics/coordinates/types";
import type { ConvexFixture } from "../../../physics/geometry/convex-fixture";
import { readPolygonNodeFixtures, readStarNodeFixtures } from "./primitives";
import {
  readBooleanOperationNodeFixtures,
  readVectorNodeFixtures,
} from "./vector";
import { readLineNodeFixtures } from "./line";

export type SupportedFigmaShapeType =
  | "RECTANGLE"
  | "ELLIPSE"
  | "POLYGON"
  | "STAR"
  | "VECTOR"
  | "BOOLEAN_OPERATION"
  | "LINE";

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

  if (resolvedType === "VECTOR" && node.type === "VECTOR") {
    const collider = readVectorNodeFixtures(node, nodeTransform);
    return {
      ...collider,
      width: node.width,
      height: node.height,
      rotationDegrees: figmaRotationFromTransform(nodeTransform),
    };
  }

  if (resolvedType === "BOOLEAN_OPERATION" && node.type === "BOOLEAN_OPERATION") {
    const collider = readBooleanOperationNodeFixtures(node, nodeTransform);
    return {
      ...collider,
      width: node.width,
      height: node.height,
      rotationDegrees: figmaRotationFromTransform(nodeTransform),
    };
  }

  if (resolvedType === "LINE" && node.type === "LINE") {
    const collider = readLineNodeFixtures(node, nodeTransform);
    return {
      center: collider.center,
      fixtures: collider.fixtures,
      width: collider.width,
      height: collider.height,
      rotationDegrees: figmaRotationFromTransform(nodeTransform),
    };
  }

  return null;
}

export { readLineNodeFixtures } from "./line";
export {
  readBooleanOperationNodeFixtures,
  readVectorNodeFixtures,
} from "./vector";
export { readPolygonNodeFixtures, readStarNodeFixtures } from "./primitives";
