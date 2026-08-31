import { serializeBakeManifest } from "../../bake/bake-manifest";
import { rebaseSimulationToNodeGeometry } from "../../bake/simulation-rebase";
import { buildMotionTracksForDynamicBodies } from "../../bake/keyframe-builder";
import type { SimulationResult } from "../../bake/simulation-result";
import type { PhysicsDocumentV1 } from "../../physics/model/physics-document";
import { runSimulation } from "../../physics/simulation/simulator";
import { PLUGIN_DATA_KEYS } from "../../shared/constants";
import { buildSimulationScene } from "../figma/figma-scene-adapter";
import { readDesignTimeBodyGeometry } from "../figma/body-definition-builder";
import { findBodyByNodeId } from "../../physics/model/body-factory";
import { removePhysicsTracksForDynamicBodiesOnly } from "../motion/motion-track-cleanup";
import { captureAndSaveLayoutSnapshot } from "../persistence/layout-snapshot-store";
import {
  createBakeManifestFromTracks,
  createMotionBakeAdapter,
  type BakeOutcome,
} from "../motion/motion-bake-adapter";
import { cacheSimulationResult } from "../simulation/simulation-service";
import { clearColliderDebugOverlay } from "../figma/collider-debug-overlay";

import type { BakeSummaryView } from "../../shared/types/bake-view";

function simulateFromConfig(
  frame: FrameNode,
  config: PhysicsDocumentV1,
): SimulationResult {
  const built = buildSimulationScene(frame, config);
  if (built.error) {
    throw new Error(built.error.message);
  }

  return runSimulation(built.scene);
}

function rebaseResultToCanvas(
  frame: FrameNode,
  result: SimulationResult,
  config: PhysicsDocumentV1,
): SimulationResult {
  const rebasedBodies = { ...result.bodies };

  for (const [bodyId, body] of Object.entries(rebasedBodies)) {
    if (body.role !== "dynamic") {
      continue;
    }

    const node = frame.children.find((child) => child.id === body.figmaNodeId);
    if (!node) {
      continue;
    }

    const bodyConfig = findBodyByNodeId(config.bodies, body.figmaNodeId);
    if (!bodyConfig) {
      continue;
    }

    const geometry = readDesignTimeBodyGeometry(node, frame, bodyConfig);
    if (!geometry) {
      continue;
    }

    rebasedBodies[bodyId] = rebaseSimulationToNodeGeometry(body, geometry);
  }

  return {
    ...result,
    bodies: rebasedBodies,
  };
}

function getDynamicNodeIds(config: PhysicsDocumentV1): Set<string> {
  return new Set(
    Object.values(config.bodies)
      .filter((body) => body.role === "dynamic")
      .map((body) => body.figmaNodeId),
  );
}

export function executeBake(
  frame: FrameNode,
  config: PhysicsDocumentV1,
): BakeSummaryView {
  const motionAdapter = createMotionBakeAdapter();

  if (!motionAdapter.isMotionAvailable()) {
    throw new Error("Figma Motion API is unavailable in this editor context.");
  }

  removePhysicsTracksForDynamicBodiesOnly(frame, config);
  clearColliderDebugOverlay(frame);
  captureAndSaveLayoutSnapshot(frame);

  const result = rebaseResultToCanvas(
    frame,
    simulateFromConfig(frame, config),
    config,
  );
  const dynamicNodeIds = getDynamicNodeIds(config);
  const bodyTracks = buildMotionTracksForDynamicBodies(
    result.bodies,
    dynamicNodeIds,
  );

  if (bodyTracks.length === 0) {
    throw new Error("Assign at least one dynamic body before baking.");
  }

  const bakeOutcome: BakeOutcome = motionAdapter.bake(
    frame,
    result,
    bodyTracks,
  );

  if (!bakeOutcome.success) {
    throw new Error(bakeOutcome.error ?? "Motion bake failed.");
  }

  const manifest = createBakeManifestFromTracks(frame.id, bodyTracks);
  frame.setPluginData(
    PLUGIN_DATA_KEYS.bakeManifest,
    serializeBakeManifest(manifest),
  );
  cacheSimulationResult(frame.id, result);

  const stepCount = bodyTracks[0]?.translationX.length ?? 0;

  return {
    success: true,
    bakedBodyCount: bakeOutcome.bakedBodyCount ?? bodyTracks.length,
    trackCount: bakeOutcome.trackCount ?? bodyTracks.length * 3,
    duration: bakeOutcome.duration ?? result.duration,
    stepCount,
  };
}
