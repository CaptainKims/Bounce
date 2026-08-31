import {
  figmaCornersFromCenter,
  figmaRotationFromTransform,
  transformLocalPoint,
} from "../../physics/coordinates/figma-transform";
import { designTimeCenterPoseGeometry } from "../../motion/motion-keyframe-math";
import type { FigmaNodeGeometry } from "../../physics/coordinates/types";
import { relativeTransformFromCenter } from "../../physics/coordinates/figma-transform";
import type { PhysicsBodyV1, PhysicsDocumentV1 } from "../../physics/model/physics-document";
import { findBodyByNodeId } from "../../physics/model/body-factory";
import type { BodyDefinition } from "../../physics/simulation/body-definition";
import type { PhysicsShape } from "../../shared/types/physics-config-view";
import { createError, type PluginError } from "../../shared/errors";
import { readMotionPropertyTracks } from "../motion/motion-keyframe-reader";
import { readPolygonFixturesFromNode } from "./shape-adapters";

/**
 * Computes shape center in the parent frame's local coordinate space.
 * Uses relativeTransform so colliders align with Figma's x/y/rotation model.
 */
export function centerFromRelativeTransform(
  transform: Transform,
  width: number,
  height: number,
): { x: number; y: number } {
  const localCenterX = width / 2;
  const localCenterY = height / 2;

  return transformLocalPoint(transform, { x: localCenterX, y: localCenterY });
}

export function rotationFromRelativeTransform(transform: Transform): number {
  return figmaRotationFromTransform(transform);
}

export function cornersFromRelativeTransform(
  transform: Transform,
  width: number,
  height: number,
): { x: number; y: number }[] {
  const localCorners = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ];

  return localCorners.map((local) => transformLocalPoint(transform, local));
}

export function readNodeGeometry(
  node: SceneNode,
  _frame: FrameNode,
): FigmaNodeGeometry | null {
  if (!("width" in node) || !("height" in node)) {
    return null;
  }

  const width = node.width;
  const height = node.height;

  if (width <= 0 || height <= 0) {
    return null;
  }

  const transform = node.relativeTransform;
  const center = centerFromRelativeTransform(transform, width, height);
  const rotationDegrees = rotationFromRelativeTransform(transform);

  return {
    figmaNodeId: node.id,
    topLeft: { x: node.x, y: node.y },
    size: { width, height },
    center,
    rotationDegrees,
    corners: cornersFromRelativeTransform(transform, width, height),
  };
}

function readPlayheadSeconds(): number {
  if (typeof figma.motion === "undefined") {
    return 0;
  }
  return figma.motion.playheadPosition ?? 0;
}

/** Reads node geometry at design time (t=0), compensating for a scrubbed playhead. */
export function readDesignTimeNodeGeometry(
  node: SceneNode,
  frame: FrameNode,
  shape: PhysicsShape,
): FigmaNodeGeometry | null {
  const geometry = readNodeGeometry(node, frame);
  if (!geometry) {
    return null;
  }

  const playhead = readPlayheadSeconds();
  if (Math.abs(playhead) <= 0.0001) {
    return geometry;
  }

  const tracks = readMotionPropertyTracks(node);
  if (!tracks) {
    throw new Error(
      `Move the Motion playhead to 0s before simulating. "${node.name}" has no Motion tracks to recover its design-time pose.`,
    );
  }

  const designPose = designTimeCenterPoseGeometry(
    {
      centerX: geometry.center.x,
      centerY: geometry.center.y,
      originX: geometry.topLeft.x,
      originY: geometry.topLeft.y,
      rotationDegrees: geometry.rotationDegrees,
      width: geometry.size.width,
      height: geometry.size.height,
      shape,
    },
    tracks,
    playhead,
  );

  return {
    ...geometry,
    topLeft: { x: designPose.originX, y: designPose.originY },
    center: { x: designPose.centerX, y: designPose.centerY },
    rotationDegrees: designPose.rotationDegrees,
    corners: figmaCornersFromCenter(
      { x: designPose.centerX, y: designPose.centerY },
      geometry.size.width,
      geometry.size.height,
      designPose.rotationDegrees,
    ),
  };
}

function resolveDesignTimeTransform(
  node: SceneNode,
  frame: FrameNode,
  shape: PhysicsShape,
  width: number,
  height: number,
): Transform {
  const nodeName = node.name;
  if (!("relativeTransform" in node)) {
    throw new Error(`"${nodeName}" does not expose a relative transform.`);
  }

  const playhead = readPlayheadSeconds();
  if (Math.abs(playhead) <= 0.0001) {
    return node.relativeTransform;
  }

  const geometry = readNodeGeometry(node, frame);
  if (!geometry) {
    return node.relativeTransform;
  }

  const tracks = readMotionPropertyTracks(node);
  if (!tracks) {
    throw new Error(
      `Move the Motion playhead to 0s before simulating. "${node.name}" has no Motion tracks to recover its design-time pose.`,
    );
  }

  const designPose = designTimeCenterPoseGeometry(
    {
      centerX: geometry.center.x,
      centerY: geometry.center.y,
      originX: geometry.topLeft.x,
      originY: geometry.topLeft.y,
      rotationDegrees: geometry.rotationDegrees,
      width,
      height,
      shape,
    },
    tracks,
    playhead,
  );

  return relativeTransformFromCenter(
    { x: designPose.centerX, y: designPose.centerY },
    width,
    height,
    designPose.rotationDegrees,
  );
}

function effectiveNodeSize(
  node: SceneNode,
  figmaType: string | undefined,
): { width: number; height: number } {
  if (!("width" in node) || !("height" in node)) {
    throw new Error("Node does not expose width and height.");
  }

  if ((figmaType ?? node.type) === "LINE" && node.type === "LINE") {
    const strokeWeight = typeof node.strokeWeight === "number" ? node.strokeWeight : 1;
    return {
      width: node.width,
      height: Math.max(node.height, strokeWeight),
    };
  }

  return { width: node.width, height: node.height };
}

function readPolygonBodyCollider(
  node: SceneNode,
  frame: FrameNode,
  bodyConfig: PhysicsDocumentV1["bodies"][string],
): {
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  rotationDegrees: number;
  fixtures: NonNullable<BodyDefinition["fixtures"]>;
} {
  const nodeName = node.name;
  if (!("width" in node) || !("height" in node)) {
    throw new Error(`Could not read geometry for "${nodeName}".`);
  }

  const nodeSize = effectiveNodeSize(node, bodyConfig.figmaType);

  const transform = resolveDesignTimeTransform(
    node,
    frame,
    bodyConfig.shape,
    nodeSize.width,
    nodeSize.height,
  );
  const collider = readPolygonFixturesFromNode(
    node,
    bodyConfig.figmaType ?? node.type,
    transform,
  );

  if (!collider) {
    throw new Error(`"${node.name}" is not a supported polygon shape node.`);
  }

  return {
    centerX: collider.center.x,
    centerY: collider.center.y,
    width: collider.width,
    height: collider.height,
    rotationDegrees: collider.rotationDegrees,
    fixtures: collider.fixtures,
  };
}

/** Frame-local geometry anchor for sim, bake rebase, and kinematic sampling. */
export function readDesignTimeBodyGeometry(
  node: SceneNode,
  frame: FrameNode,
  bodyConfig: PhysicsBodyV1,
): FigmaNodeGeometry | null {
  if (bodyConfig.shape === "polygon") {
    try {
      const collider = readPolygonBodyCollider(node, frame, bodyConfig);
      return {
        figmaNodeId: node.id,
        topLeft: {
          x: "x" in node ? node.x : collider.centerX - collider.width / 2,
          y: "y" in node ? node.y : collider.centerY - collider.height / 2,
        },
        size: { width: collider.width, height: collider.height },
        center: { x: collider.centerX, y: collider.centerY },
        rotationDegrees: collider.rotationDegrees,
        corners: figmaCornersFromCenter(
          { x: collider.centerX, y: collider.centerY },
          collider.width,
          collider.height,
          collider.rotationDegrees,
        ),
        fixtures: collider.fixtures,
      };
    } catch {
      return null;
    }
  }

  return readDesignTimeNodeGeometry(node, frame, bodyConfig.shape);
}

export function buildBodyDefinitions(
  frame: FrameNode,
  config: PhysicsDocumentV1,
): { definitions: BodyDefinition[]; error?: PluginError } {
  const assignedBodies = Object.values(config.bodies);

  if (assignedBodies.length === 0) {
    return {
      definitions: [],
      error: createError(
        "INVALID_CONFIG",
        "Assign at least one dynamic body before running simulation.",
      ),
    };
  }

  if (!assignedBodies.some((body) => body.role === "dynamic")) {
    return {
      definitions: [],
      error: createError(
        "INVALID_CONFIG",
        "Simulation requires at least one dynamic body.",
      ),
    };
  }

  const definitions: BodyDefinition[] = [];
  const childById = new Map(frame.children.map((child) => [child.id, child]));

  for (const bodyConfig of assignedBodies) {
    const node = childById.get(bodyConfig.figmaNodeId);
    if (!node) {
      return {
        definitions: [],
        error: createError(
          "NODE_NOT_FOUND",
          `Configured object "${bodyConfig.figmaNodeId}" is no longer in the frame.`,
        ),
      };
    }

    if (bodyConfig.shape === "polygon") {
      const geometry = readDesignTimeBodyGeometry(node, frame, bodyConfig);
      if (!geometry?.fixtures?.length) {
        return {
          definitions: [],
          error: createError(
            "UNSUPPORTED_NODE",
            `Could not read polygon geometry for "${node.name}".`,
          ),
        };
      }

      definitions.push({
        bodyId: bodyConfig.id,
        figmaNodeId: bodyConfig.figmaNodeId,
        role: bodyConfig.role,
        shape: bodyConfig.shape,
        centerX: geometry.center.x,
        centerY: geometry.center.y,
        width: geometry.size.width,
        height: geometry.size.height,
        rotationDegrees: geometry.rotationDegrees,
        fixtures: geometry.fixtures,
        mass: bodyConfig.mass,
        friction: bodyConfig.friction,
        restitution: bodyConfig.restitution,
      });
      continue;
    }

    const geometry = readDesignTimeNodeGeometry(node, frame, bodyConfig.shape);
    if (!geometry) {
      return {
        definitions: [],
        error: createError(
          "UNSUPPORTED_NODE",
          `Could not read geometry for "${node.name}".`,
        ),
      };
    }

    definitions.push({
      bodyId: bodyConfig.id,
      figmaNodeId: bodyConfig.figmaNodeId,
      role: bodyConfig.role,
      shape: bodyConfig.shape,
      centerX: geometry.center.x,
      centerY: geometry.center.y,
      width: geometry.size.width,
      height: geometry.size.height,
      rotationDegrees: geometry.rotationDegrees,
      corners: geometry.corners,
      mass: bodyConfig.mass,
      friction: bodyConfig.friction,
      restitution: bodyConfig.restitution,
    });
  }

  return { definitions };
}

export function findConfiguredBodyForNode(
  config: PhysicsDocumentV1,
  figmaNodeId: string,
) {
  return findBodyByNodeId(config.bodies, figmaNodeId);
}

// Re-export for tests
export { degreesToRadians } from "../../physics/coordinates/coordinate-converter";
