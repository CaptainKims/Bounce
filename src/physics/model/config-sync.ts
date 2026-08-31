import type { PhysicsDocumentV1, PhysicsBodyV1 } from "./physics-document";
import { createEmptyPhysicsDocument } from "./physics-document";
import { findBodyByNodeId } from "./body-factory";

export interface ConfigSyncResult {
  config: PhysicsDocumentV1;
  prunedBodyIds: string[];
  wasReset: boolean;
  repairedFrameId: boolean;
}

/**
 * Reconciles persisted config with the current frame's direct children.
 * - Resets only when config version is unsupported
 * - Repairs sceneFrameId mismatches without wiping bodies
 * - Removes bodies whose Figma nodes no longer exist as direct children
 */
export function syncConfigWithChildren(
  config: PhysicsDocumentV1,
  sceneFrameId: string,
  childNodeIds: readonly string[],
): ConfigSyncResult {
  if (config.version !== 1) {
    return {
      config: createEmptyPhysicsDocument(sceneFrameId),
      prunedBodyIds: Object.keys(config.bodies),
      wasReset: true,
      repairedFrameId: false,
    };
  }

  const repairedFrameId = config.sceneFrameId !== sceneFrameId;
  const workingConfig: PhysicsDocumentV1 = repairedFrameId
    ? { ...config, sceneFrameId }
    : config;

  const childIds = new Set(childNodeIds);
  const prunedBodyIds: string[] = [];
  const bodies: Record<string, PhysicsBodyV1> = {};

  for (const [bodyId, body] of Object.entries(workingConfig.bodies)) {
    if (childIds.has(body.figmaNodeId)) {
      bodies[bodyId] = body;
    } else {
      prunedBodyIds.push(bodyId);
    }
  }

  const existingBodyCount = Object.keys(workingConfig.bodies).length;
  const prunedEverything =
    existingBodyCount > 0 &&
    Object.keys(bodies).length === 0 &&
    childNodeIds.length === 0;

  if (prunedEverything) {
    return {
      config: {
        ...workingConfig,
        sceneFrameId,
      },
      prunedBodyIds: [],
      wasReset: false,
      repairedFrameId,
    };
  }

  return {
    config: {
      ...workingConfig,
      sceneFrameId,
      bodies,
    },
    prunedBodyIds,
    wasReset: false,
    repairedFrameId,
  };
}

export function removeBodyByNodeId(
  config: PhysicsDocumentV1,
  figmaNodeId: string,
): PhysicsDocumentV1 {
  const existing = findBodyByNodeId(config.bodies, figmaNodeId);
  if (!existing) {
    return config;
  }

  const bodies = { ...config.bodies };
  delete bodies[existing.id];

  return { ...config, bodies };
}

export function upsertBody(
  config: PhysicsDocumentV1,
  body: PhysicsBodyV1,
): PhysicsDocumentV1 {
  return {
    ...config,
    bodies: {
      ...config.bodies,
      [body.id]: body,
    },
  };
}
