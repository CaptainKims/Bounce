import type { SimulationResult } from "../../bake/simulation-result";
import type { PhysicsDocumentV1 } from "../../physics/model/physics-document";
import { runSimulation } from "../../physics/simulation/simulator";
import type { SceneBody } from "../../physics/simulation/simulation-scene";
import type { SimulationSummaryView } from "../../shared/types/simulation-view";
import { buildSimulationScene } from "../figma/figma-scene-adapter";
import { colliderDebugEntriesFromDefinitions } from "../figma/collider-debug-builder";
import {
  clearColliderDebugOverlay,
  renderColliderDebugOverlay,
} from "../figma/collider-debug-overlay";

let cachedResult: SimulationResult | null = null;
let cachedFrameId: string | null = null;

export function getCachedSimulationResult(
  frameId: string,
): SimulationResult | null {
  if (cachedFrameId !== frameId) {
    return null;
  }
  return cachedResult;
}

export function cacheSimulationResult(
  frameId: string,
  result: SimulationResult,
): void {
  cachedResult = result;
  cachedFrameId = frameId;
}

export function clearSimulationCache(): void {
  cachedResult = null;
  cachedFrameId = null;
}

export { clearColliderDebugOverlay };

function summarizeResult(
  result: SimulationResult,
  sceneBodies: SceneBody[],
): SimulationSummaryView {
  const roleByBodyId = new Map(
    sceneBodies.map((body) => [body.bodyId, body.role]),
  );

  const bodySummaries = Object.values(result.bodies).map((body) => {
    const first = body.samples[0] ?? body.initialTransform;
    const last = body.samples[body.samples.length - 1] ?? body.initialTransform;
    const role = roleByBodyId.get(body.bodyId) ?? "dynamic";

    return {
      bodyId: body.bodyId,
      figmaNodeId: body.figmaNodeId,
      role,
      sampleCount: body.samples.length,
      initial: {
        x: round(first.x),
        y: round(first.y),
        rotation: round(first.rotation),
      },
      final: {
        x: round(last.x),
        y: round(last.y),
        rotation: round(last.rotation),
      },
    };
  });

  return {
    success: true,
    duration: result.duration,
    fps: result.fps,
    stepCount: bodySummaries[0]?.sampleCount ?? 0,
    bodyCount: bodySummaries.length,
    dynamicBodyCount: sceneBodies.filter((body) => body.role === "dynamic")
      .length,
    staticBodyCount: sceneBodies.filter((body) => body.role === "static").length,
    kinematicBodyCount: sceneBodies.filter((body) => body.role === "kinematic")
      .length,
    bodies: bodySummaries,
  };
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export function executeSimulation(
  frame: FrameNode,
  config: PhysicsDocumentV1,
): SimulationSummaryView {
  const built = buildSimulationScene(frame, config);
  if (built.error) {
    throw new Error(built.error.message);
  }

  const sceneBodies = built.scene.bodies.filter((body) => !body.synthetic);
  renderColliderDebugOverlay(
    frame,
    colliderDebugEntriesFromDefinitions(built.definitions),
  );

  const result = runSimulation(built.scene);

  cachedResult = result;
  cachedFrameId = frame.id;

  return summarizeResult(result, sceneBodies);
}
