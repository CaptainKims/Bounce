import type { PhysicsDocumentV1 } from "../../physics/model/physics-document";
import { findBodyByNodeId } from "../../physics/model/body-factory";
import { buildFrameWallBodies } from "../../physics/simulation/frame-wall-builder";
import type { SceneBody, SimulationScene } from "../../physics/simulation/simulation-scene";
import type { BodyDefinition } from "../../physics/simulation/body-definition";
import { createError, type PluginError } from "../../shared/errors";
import {
  buildBodyDefinitions,
  readDesignTimeBodyGeometry,
} from "./body-definition-builder";
import { readKinematicPoseSamplesFromNode } from "../motion/motion-keyframe-reader";

export interface BuildSimulationSceneResult {
  scene: SimulationScene;
  definitions: BodyDefinition[];
  error?: PluginError;
}

function sceneBodyFromDefinition(
  definition: ReturnType<typeof buildBodyDefinitions>["definitions"][number],
  extras?: Partial<SceneBody>,
): SceneBody {
  return {
    ...definition,
    role: definition.role,
    ...extras,
  };
}

export function buildSimulationScene(
  frame: FrameNode,
  config: PhysicsDocumentV1,
): BuildSimulationSceneResult {
  const built = buildBodyDefinitions(frame, config);
  if (built.error) {
    return { scene: emptyScene(config), definitions: [], error: built.error };
  }

  const bodies: SceneBody[] = [];
  const childById = new Map(frame.children.map((child) => [child.id, child]));

  for (const definition of built.definitions) {
    const node = childById.get(definition.figmaNodeId);
    if (!node) {
      continue;
    }

    let kinematicPath: SceneBody["kinematicPath"];
    if (definition.role === "kinematic") {
      const bodyConfig = findBodyByNodeId(config.bodies, definition.figmaNodeId);
      if (!bodyConfig) {
        continue;
      }

      const geometry = readDesignTimeBodyGeometry(node, frame, bodyConfig);
      if (!geometry) {
        return {
          scene: emptyScene(config),
          definitions: [],
          error: createError(
            "UNSUPPORTED_NODE",
            `Could not read geometry for kinematic object "${node.name}".`,
          ),
        };
      }

      kinematicPath =
        readKinematicPoseSamplesFromNode(
          node,
          {
            centerX: geometry.center.x,
            centerY: geometry.center.y,
            originX: geometry.topLeft.x,
            originY: geometry.topLeft.y,
            rotationDegrees: geometry.rotationDegrees,
            width: geometry.size.width,
            height: geometry.size.height,
            shape: definition.shape,
          },
          config.world.duration,
          config.world.fps,
        ) ?? undefined;

      if (!kinematicPath) {
        return {
          scene: emptyScene(config),
          definitions: [],
          error: createError(
            "INVALID_CONFIG",
            `"${node.name}" is Animated but has no Motion keyframes. Add TRANSLATION or ROTATION tracks first.`,
          ),
        };
      }
    }

    bodies.push(
      sceneBodyFromDefinition(definition, {
        kinematicPath,
      }),
    );
  }

  if (config.world.frameBoundsAsWalls) {
    bodies.push(
      ...buildFrameWallBodies({
        frameWidth: frame.width,
        frameHeight: frame.height,
        thickness: config.world.wallThickness,
      }),
    );
  }

  return {
    scene: {
      world: {
        gravityX: config.world.gravity.x,
        gravityY: config.world.gravity.y,
        duration: config.world.duration,
        fps: config.world.fps,
      },
      bodies,
    },
    definitions: built.definitions,
  };
}

function emptyScene(config: PhysicsDocumentV1): SimulationScene {
  return {
    world: {
      gravityX: config.world.gravity.x,
      gravityY: config.world.gravity.y,
      duration: config.world.duration,
      fps: config.world.fps,
    },
    bodies: [],
  };
}
