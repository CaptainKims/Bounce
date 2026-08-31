import type { PhysicsDocumentV1 } from "../../physics/model/physics-document";
import {
  loadOrCreatePhysicsDocument,
  serializePhysicsDocument,
} from "../../physics/model/serialization";
import { PLUGIN_DATA_KEYS } from "../../shared/constants";

export function readPhysicsConfigRaw(frame: FrameNode): string | null {
  const raw = frame.getPluginData(PLUGIN_DATA_KEYS.physicsConfig);
  return raw || null;
}

export function loadPhysicsConfig(frame: FrameNode): {
  config: PhysicsDocumentV1;
  warning?: string;
} {
  return loadOrCreatePhysicsDocument(frame, readPhysicsConfigRaw(frame));
}

export function savePhysicsConfig(
  frame: FrameNode,
  config: PhysicsDocumentV1,
): void {
  frame.setPluginData(
    PLUGIN_DATA_KEYS.physicsConfig,
    serializePhysicsDocument({
      ...config,
      sceneFrameId: frame.id,
    }),
  );
}
