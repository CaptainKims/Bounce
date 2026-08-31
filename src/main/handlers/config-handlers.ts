import type { PhysicsBodyV1, PhysicsDocumentV1 } from "../../physics/model/physics-document";
import { createPhysicsBody, findBodyByNodeId } from "../../physics/model/body-factory";
import { defaultBodyProperties } from "../../physics/model/defaults";
import {
  removeBodyByNodeId,
  upsertBody,
} from "../../physics/model/config-sync";
import { clampBody, clampWorld } from "../../physics/model/serialization";
import { worldConfigViewToDomain } from "../../physics/model/view-mappers";
import type { BodyAssignment, WorldConfigView } from "../../shared/types/physics-config-view";
import { createError } from "../../shared/errors";

export interface BodyPropertyPatch {
  mass?: number;
  friction?: number;
  restitution?: number;
}

export function applyWorldSettings(
  config: PhysicsDocumentV1,
  worldView: WorldConfigView,
): PhysicsDocumentV1 {
  return {
    ...config,
    world: clampWorld(worldConfigViewToDomain(worldView)),
  };
}

export function applyBodyAssignment(
  config: PhysicsDocumentV1,
  figmaNodeId: string,
  figmaType: string,
  assignment: BodyAssignment,
): { config: PhysicsDocumentV1; error?: ReturnType<typeof createError> } {
  if (assignment === "none") {
    return { config: removeBodyByNodeId(config, figmaNodeId) };
  }

  const existing = findBodyByNodeId(config.bodies, figmaNodeId);
  if (existing) {
    const roleChanged = existing.role !== assignment;
    const updated = clampBody({
      ...existing,
      role: assignment,
      ...(roleChanged ? defaultBodyProperties(assignment) : {}),
    });
    return { config: upsertBody(config, updated) };
  }

  const created = createPhysicsBody(figmaNodeId, figmaType, assignment);
  if (!created) {
    return {
      config,
      error: createError(
        "UNSUPPORTED_NODE",
        "Only rectangles, ellipses, polygons, stars, vectors, boolean operations, and lines can be assigned as physics bodies.",
      ),
    };
  }

  return { config: upsertBody(config, clampBody(created)) };
}

export function applyBodyProperties(
  config: PhysicsDocumentV1,
  figmaNodeId: string,
  patch: BodyPropertyPatch,
): { config: PhysicsDocumentV1; error?: ReturnType<typeof createError> } {
  const existing = findBodyByNodeId(config.bodies, figmaNodeId);
  if (!existing) {
    return {
      config,
      error: createError("NODE_NOT_FOUND", "Object is not assigned as a physics body."),
    };
  }

  const updated: PhysicsBodyV1 = clampBody({
    ...existing,
    ...(patch.mass !== undefined ? { mass: patch.mass } : {}),
    ...(patch.friction !== undefined ? { friction: patch.friction } : {}),
    ...(patch.restitution !== undefined ? { restitution: patch.restitution } : {}),
  });

  return { config: upsertBody(config, updated) };
}
