import type { PhysicsSample, SimulationResult } from "../../bake/simulation-result";
import { figmaGravityToEngine } from "../coordinates/gravity-config";
import { createPhysicsEngine } from "../engine/physics-engine-factory";
import type { PhysicsEngine } from "../engine/physics-engine";
import {
  colliderSubstepHintsFromBodies,
  stepFrameWithAdaptiveSubsteps,
} from "./adaptive-substep";
import { sampleKinematicPath } from "./kinematic-pose";
import { sceneBodyToDefinition } from "./scene-body-converter";
import type { SimulationScene } from "./simulation-scene";
import { isSampledSceneBody } from "./simulation-scene";

function toPhysicsSample(
  time: number,
  state: {
    transform: { x: number; y: number; rotation: number };
    velocityX: number;
    velocityY: number;
    angularVelocity: number;
    angleRadians: number;
  },
): PhysicsSample {
  return {
    time,
    x: state.transform.x,
    y: state.transform.y,
    rotation: state.transform.rotation,
    angleRadians: state.angleRadians,
    vx: state.velocityX,
    vy: state.velocityY,
    angularVelocity: state.angularVelocity,
  };
}

export interface RunSimulationOptions {
  /** Override the default physics backend (defaults to active engine kind). */
  engine?: PhysicsEngine;
}

function applyKinematicPoses(
  engine: PhysicsEngine,
  handle: ReturnType<PhysicsEngine["createWorld"]>,
  scene: SimulationScene,
  timeSeconds: number,
): void {
  for (const body of scene.bodies) {
    if (body.role !== "kinematic" || !body.kinematicPath) {
      continue;
    }

    const pose = sampleKinematicPath(body.kinematicPath, timeSeconds);
    engine.setBodyTransform(handle, body.bodyId, {
      x: pose.centerX,
      y: pose.centerY,
      rotation: pose.rotationDegrees,
    });
  }
}

export function runSimulation(
  scene: SimulationScene,
  runOptions?: RunSimulationOptions,
): SimulationResult {
  const { world, bodies } = scene;
  const dynamicBodies = bodies.filter((body) => body.role === "dynamic");

  if (dynamicBodies.length === 0) {
    throw new Error("Simulation requires at least one dynamic body.");
  }

  const gravity = figmaGravityToEngine({
    x: world.gravityX,
    y: world.gravityY,
  });
  const worldConfig = { gravityX: gravity.x, gravityY: gravity.y };

  const engine = runOptions?.engine ?? createPhysicsEngine();
  const handle = engine.createWorld(worldConfig);
  const sampleIntervalMs = 1000 / world.fps;
  const physicsStepMs = engine.getIntegrationStepMs(worldConfig);
  const substepHints = colliderSubstepHintsFromBodies(
    bodies.map((body) => ({
      role: (body.role === "kinematic" ? "static" : body.role) as
        | "static"
        | "dynamic",
      shape: body.shape,
      width: body.width,
      height: body.height,
    })),
  );

  const sampledBodies = bodies.filter(isSampledSceneBody);
  const dynamicBodyIds = new Set(dynamicBodies.map((body) => body.bodyId));

  try {
    for (const body of bodies) {
      engine.addBody(handle, sceneBodyToDefinition(body));
    }

    applyKinematicPoses(engine, handle, scene, 0);

    const stepCount = Math.max(1, Math.round(world.duration * world.fps));
    const result: SimulationResult = {
      duration: world.duration,
      fps: world.fps,
      sampleIntervalMs,
      physicsStepMs,
      engineKind: engine.kind,
      bodies: {},
    };

    for (const body of sampledBodies) {
      result.bodies[body.bodyId] = {
        bodyId: body.bodyId,
        figmaNodeId: body.figmaNodeId,
        role: body.role,
        shape: body.shape,
        width: body.width,
        height: body.height,
        initialTransform: {
          time: 0,
          x: body.centerX,
          y: body.centerY,
          rotation: body.rotationDegrees,
        },
        samples: [],
      };
    }

    for (let step = 0; step <= stepCount; step += 1) {
      const time = step / world.fps;
      applyKinematicPoses(engine, handle, scene, time);

      const states = engine.getBodyStates(handle);

      for (const state of states) {
        const entry = result.bodies[state.bodyId];
        if (!entry) {
          continue;
        }

        entry.samples.push(toPhysicsSample(time, state));
      }

      if (step < stepCount) {
        let elapsedInFrameMs = 0;
        stepFrameWithAdaptiveSubsteps(
          (deltaMs) => {
            elapsedInFrameMs += deltaMs;
            applyKinematicPoses(
              engine,
              handle,
              scene,
              time + elapsedInFrameMs / 1000,
            );
            engine.step(handle, deltaMs);
          },
          () =>
            engine
              .getBodyStates(handle)
              .filter((state) => dynamicBodyIds.has(state.bodyId)),
          sampleIntervalMs,
          worldConfig.gravityX,
          worldConfig.gravityY,
          substepHints,
        );
      }
    }

    return result;
  } finally {
    engine.destroy(handle);
  }
}

/** Builds a {@link SimulationScene} from legacy diagnostic options. */
export function sceneFromLegacyOptions(options: {
  world: SimulationScene["world"];
  bodies: Array<SimulationScene["bodies"][number] | Omit<SimulationScene["bodies"][number], "kinematicPath" | "synthetic">>;
}): SimulationScene {
  return {
    world: options.world,
    bodies: options.bodies.map((body) => ({
      ...body,
      kinematicPath: "kinematicPath" in body ? body.kinematicPath : undefined,
      synthetic: "synthetic" in body ? body.synthetic : undefined,
    })),
  };
}
