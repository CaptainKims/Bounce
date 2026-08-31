import type { ChildObjectInfo, SelectionState } from "../../shared/types/selection";
import type { InspectedChild } from "./node-inspector";
import type { PhysicsDocumentV1 } from "../../physics/model/physics-document";
import { findBodyByNodeId } from "../../physics/model/body-factory";
import { syncConfigWithChildren } from "../../physics/model/config-sync";
import {
  toBodyConfigView,
  toPhysicsConfigView,
} from "../../physics/model/view-mappers";
import { loadPhysicsConfig, savePhysicsConfig } from "../persistence/config-store";
import { inspectDirectChildren } from "./node-inspector";
import { validateSelection } from "./selection";

function enrichChildWithConfig(
  child: InspectedChild,
  config: PhysicsDocumentV1,
): ChildObjectInfo {
  const body = findBodyByNodeId(config.bodies, child.id);

  if (!body) {
    return {
      ...child,
      assignment: "none",
    };
  }

  return {
    ...child,
    assignment: body.role,
    body: toBodyConfigView(body),
  };
}

function syncConfigForFrame(frame: FrameNode): {
  config: PhysicsDocumentV1;
  warning?: string;
  prunedBodyIds: string[];
  repairedFrameId: boolean;
} {
  const loaded = loadPhysicsConfig(frame);
  const childIds = frame.children.map((child) => child.id);
  const synced = syncConfigWithChildren(loaded.config, frame.id, childIds);

  let warning = loaded.warning;
  if (synced.prunedBodyIds.length > 0) {
    warning = `Removed ${synced.prunedBodyIds.length} missing object(s) from config.`;
  }

  return {
    config: synced.config,
    warning,
    prunedBodyIds: synced.prunedBodyIds,
    repairedFrameId: synced.repairedFrameId,
  };
}

export function buildSceneState(
  selection: readonly SceneNode[],
): SelectionState {
  const validation = validateSelection(selection);

  if (!validation.ok) {
    return validation.state;
  }

  const frame = validation.frame;
  const synced = syncConfigForFrame(frame);

  const baseChildren = inspectDirectChildren(frame);
  const children = baseChildren.map((child) =>
    enrichChildWithConfig(child, synced.config),
  );

  return {
    kind: "valid",
    frame: validation.info,
    children,
    config: toPhysicsConfigView(synced.config),
    configWarning: synced.warning,
  };
}

export function getSelectedFrame(
  selection: readonly SceneNode[],
): FrameNode | null {
  const validation = validateSelection(selection);
  return validation.ok ? validation.frame : null;
}

export function loadSyncedConfig(frame: FrameNode): PhysicsDocumentV1 {
  const synced = syncConfigForFrame(frame);

  if (synced.prunedBodyIds.length > 0 || synced.repairedFrameId) {
    savePhysicsConfig(frame, synced.config);
  }

  return synced.config;
}

/** Loads config for simulation/bake without writing during read. */
export function loadConfigForOperation(frame: FrameNode): PhysicsDocumentV1 {
  return syncConfigForFrame(frame).config;
}

export function persistConfig(frame: FrameNode, config: PhysicsDocumentV1): void {
  savePhysicsConfig(frame, config);
}
