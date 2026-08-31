import type { PhysicsBodyV1 } from "./physics-document";
import { defaultBodyProperties } from "./defaults";

export type PhysicsShape = PhysicsBodyV1["shape"];

export function figmaTypeToShape(figmaType: string): PhysicsShape | null {
  if (figmaType === "RECTANGLE") {
    return "rectangle";
  }
  if (figmaType === "ELLIPSE") {
    return "circle";
  }
  if (figmaType === "POLYGON" || figmaType === "STAR") {
    return "polygon";
  }
  if (figmaType === "VECTOR" || figmaType === "BOOLEAN_OPERATION") {
    return "polygon";
  }
  if (figmaType === "LINE") {
    return "polygon";
  }
  return null;
}

export function createBodyId(figmaNodeId: string): string {
  return `body-${figmaNodeId}`;
}

export function createPhysicsBody(
  figmaNodeId: string,
  figmaType: string,
  role: PhysicsBodyV1["role"],
): PhysicsBodyV1 | null {
  const shape = figmaTypeToShape(figmaType);
  if (!shape) {
    return null;
  }

  return {
    id: createBodyId(figmaNodeId),
    figmaNodeId,
    role,
    shape,
    figmaType,
    ...defaultBodyProperties(role),
  };
}

export function findBodyByNodeId(
  bodies: Record<string, PhysicsBodyV1>,
  figmaNodeId: string,
): PhysicsBodyV1 | undefined {
  return Object.values(bodies).find((body) => body.figmaNodeId === figmaNodeId);
}
