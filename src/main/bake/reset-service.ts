import { parseBakeManifest } from "../../bake/bake-manifest";
import { createEmptyPhysicsDocument } from "../../physics/model/physics-document";
import { PLUGIN_DATA_KEYS } from "../../shared/constants";
import type { ResetSummaryView } from "../../shared/types/reset-view";
import { clearColliderDebugOverlay } from "../figma/collider-debug-overlay";
import { removeOwnedPluginMotionTracksForReset } from "../motion/motion-track-cleanup";
import { savePhysicsConfig } from "../persistence/config-store";
import {
  loadLayoutSnapshot,
  restoreLayoutSnapshot,
  restoreTimelineDuration,
} from "../persistence/layout-snapshot";
import { clearAllPluginData } from "../persistence/plugin-data";
import { clearSimulationCache } from "../simulation/simulation-service";

function countRemainingOwnedPluginTracks(frame: FrameNode): number {
  let count = 0;

  for (const child of frame.children) {
    if (!("manualKeyframeTracks" in child)) {
      continue;
    }

    const tracks = child.manualKeyframeTracks as MotionNodeMixin["manualKeyframeTracks"];
    for (const track of Object.values(tracks)) {
      if (
        track &&
        typeof track === "object" &&
        "id" in track &&
        typeof track.id === "string" &&
        track.id.startsWith("figma-physics:")
      ) {
        count += 1;
      }
    }
  }

  return count;
}

/**
 * Idempotent scene cleanup after sim/bake experiments.
 * Order: load snapshot → motion tracks → layout/timeline → overlays → plugin data → config → caches.
 */
export function executeReset(frame: FrameNode): ResetSummaryView {
  const snapshot = loadLayoutSnapshot(frame);
  const manifest = parseBakeManifest(
    frame.getPluginData(PLUGIN_DATA_KEYS.bakeManifest),
  );

  const removedTrackCount = removeOwnedPluginMotionTracksForReset(frame, manifest);
  const restoredNodeCount = snapshot ? restoreLayoutSnapshot(frame, snapshot) : 0;
  const timelineRestored = snapshot
    ? restoreTimelineDuration(frame, snapshot.timelineDurationSeconds)
    : false;

  clearColliderDebugOverlay(frame);
  const clearedPluginKeys = clearAllPluginData(frame);

  const emptyConfig = createEmptyPhysicsDocument(frame.id);
  savePhysicsConfig(frame, emptyConfig);
  clearSimulationCache();

  const remainingOwnedTracks = countRemainingOwnedPluginTracks(frame);

  return {
    success: remainingOwnedTracks === 0,
    removedTrackCount,
    restoredNodeCount,
    timelineRestored,
    clearedPluginKeys,
    clearedAssignments: true,
  };
}
