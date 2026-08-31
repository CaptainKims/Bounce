import type { BakeManifestV1, BakedMotionField } from "../../bake/bake-manifest";
import { BAKED_MOTION_FIELDS } from "../../bake/bake-manifest";
import type { PhysicsDocumentV1 } from "../../physics/model/physics-document";
import { findBodyByNodeId } from "../../physics/model/body-factory";
import { MOTION_TRACK_ID_PREFIX } from "../../shared/constants";

type MotionCapableNode = SceneNode & {
  removeManualKeyframeTrack: MotionNodeMixin["removeManualKeyframeTrack"];
  manualKeyframeTracks: MotionNodeMixin["manualKeyframeTracks"];
};

export function isMotionCapableNode(node: SceneNode): node is MotionCapableNode {
  return (
    "removeManualKeyframeTrack" in node && "manualKeyframeTracks" in node
  );
}

function hasTrack(
  node: MotionCapableNode,
  field: BakedMotionField,
): boolean {
  return node.manualKeyframeTracks[field] !== undefined;
}

function removeTrackField(
  node: MotionCapableNode,
  field: BakedMotionField,
): boolean {
  if (!hasTrack(node, field)) {
    return false;
  }

  node.removeManualKeyframeTrack({ type: "PROPERTY", name: field });
  return true;
}

/**
 * Removes every manual Motion track on physics-related fields, regardless of id.
 * Prefer {@link removeOwnedPluginMotionTracks} for reset — it preserves user keyframes.
 */
export function removeAllPhysicsMotionTracks(frame: FrameNode): number {
  let removedCount = 0;

  for (const child of frame.children) {
    if (!isMotionCapableNode(child)) {
      continue;
    }

    for (const field of BAKED_MOTION_FIELDS) {
      if (removeTrackField(child, field)) {
        removedCount += 1;
      }
    }
  }

  return removedCount;
}

function isOwnedTrack(
  track: { id: string } | undefined,
): track is { id: string } {
  return Boolean(track?.id.startsWith(MOTION_TRACK_ID_PREFIX));
}

/** Removes plugin-owned Motion tracks only on dynamic bodies — preserves Animated keyframes. */
export function removePhysicsTracksForDynamicBodiesOnly(
  frame: FrameNode,
  config: PhysicsDocumentV1,
): number {
  let removedCount = 0;

  for (const child of frame.children) {
    const body = findBodyByNodeId(config.bodies, child.id);
    if (!body || body.role !== "dynamic") {
      continue;
    }

    if (!isMotionCapableNode(child)) {
      continue;
    }

    for (const field of BAKED_MOTION_FIELDS) {
      const track = child.manualKeyframeTracks[field];
      if (isOwnedTrack(track) && removeTrackField(child, field)) {
        removedCount += 1;
      }
    }
  }

  return removedCount;
}

/** Removes plugin-owned tracks (manifest + prefixed ids) without double-counting. */
export function removeOwnedPluginMotionTracksForReset(
  frame: FrameNode,
  manifest: BakeManifestV1 | null,
): number {
  const removedKeys = new Set<string>();
  const childById = new Map(frame.children.map((child) => [child.id, child]));

  if (manifest) {
    for (const [figmaNodeId, fields] of Object.entries(manifest.tracks)) {
      const node = childById.get(figmaNodeId);
      if (!node || !isMotionCapableNode(node)) {
        continue;
      }

      for (const field of fields) {
        if (removeTrackField(node, field)) {
          removedKeys.add(`${figmaNodeId}:${field}`);
        }
      }
    }
  }

  for (const child of frame.children) {
    if (!isMotionCapableNode(child)) {
      continue;
    }

    for (const field of BAKED_MOTION_FIELDS) {
      const key = `${child.id}:${field}`;
      if (removedKeys.has(key)) {
        continue;
      }

      const track = child.manualKeyframeTracks[field];
      if (isOwnedTrack(track) && removeTrackField(child, field)) {
        removedKeys.add(key);
      }
    }
  }

  return removedKeys.size;
}

/** Removes plugin-owned tracks (prefixed ids). */
export function removeOwnedPluginMotionTracks(frame: FrameNode): number {
  let removedCount = 0;

  for (const child of frame.children) {
    if (!isMotionCapableNode(child)) {
      continue;
    }

    for (const field of BAKED_MOTION_FIELDS) {
      const track = child.manualKeyframeTracks[field];
      if (isOwnedTrack(track) && removeTrackField(child, field)) {
        removedCount += 1;
      }
    }
  }

  return removedCount;
}
