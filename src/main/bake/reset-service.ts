import { parseBakeManifest } from "../../bake/bake-manifest";
import { createEmptyPhysicsDocument } from "../../physics/model/physics-document";
import { PLUGIN_DATA_KEYS } from "../../shared/constants";
import type { ResetSummaryView } from "../../shared/types/reset-view";
import { createMotionBakeAdapter } from "../motion/motion-bake-adapter";
import { removeOwnedPluginMotionTracks } from "../motion/motion-track-cleanup";
import { savePhysicsConfig } from "../persistence/config-store";
import {
  clearLayoutSnapshot,
  restoreSavedLayoutSnapshot,
} from "../persistence/layout-snapshot-store";
import { clearSimulationCache } from "../simulation/simulation-service";
import { clearColliderDebugOverlay } from "../figma/collider-debug-overlay";

function clearPluginDataKey(frame: FrameNode, key: string): void {
  frame.setPluginData(key, "");
}

export function executeReset(frame: FrameNode): ResetSummaryView {
  const manifest = parseBakeManifest(
    frame.getPluginData(PLUGIN_DATA_KEYS.bakeManifest),
  );
  const motionAdapter = createMotionBakeAdapter();
  motionAdapter.removeOwnedTracks(frame, manifest);
  const removedTrackCount = removeOwnedPluginMotionTracks(frame);
  const restoredNodeCount = restoreSavedLayoutSnapshot(frame);

  clearPluginDataKey(frame, PLUGIN_DATA_KEYS.bakeManifest);
  clearLayoutSnapshot(frame);
  clearSimulationCache();
  clearColliderDebugOverlay(frame);

  const emptyConfig = createEmptyPhysicsDocument(frame.id);
  savePhysicsConfig(frame, emptyConfig);

  return {
    success: true,
    removedTrackCount,
    restoredNodeCount,
    clearedAssignments: true,
  };
}
