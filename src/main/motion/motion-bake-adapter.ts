/**
 * Maps physics simulation samples to Figma Motion manual keyframe tracks.
 *
 * Motion semantics (verified against @figma/plugin-typings):
 * - TRANSLATION_X/Y and ROTATION tracks use baseValue 0.
 * - Keyframe values are deltas from the node's design-time pose at t=0.
 * - Manual TRANSLATION_X/Y animate parent-space center motion (not transform-origin).
 * - ROTATION deltas must stay continuous (no [-180,180] wrapping).
 */
import {
  BAKED_MOTION_FIELDS,
  type BakeManifestV1,
  type BakedMotionField,
} from "../../bake/bake-manifest";
import { BAKE_KEYFRAME_EASING } from "../../bake/keyframe-builder";
import type { BodyMotionTracks } from "../../bake/keyframe-builder";
import type { SimulationResult } from "../../bake/simulation-result";
import { MOTION_TRACK_ID_PREFIX } from "../../shared/constants";

export interface BakeOutcome {
  success: boolean;
  error?: string;
  bakedBodyCount?: number;
  trackCount?: number;
  duration?: number;
}

type MotionCapableNode = SceneNode & {
  applyManualKeyframeTrack: MotionNodeMixin["applyManualKeyframeTrack"];
  removeManualKeyframeTrack: MotionNodeMixin["removeManualKeyframeTrack"];
  setTimelineDuration: MotionNodeMixin["setTimelineDuration"];
  timelines: MotionNodeMixin["timelines"];
};

function isMotionCapableNode(node: SceneNode): node is MotionCapableNode {
  return (
    "applyManualKeyframeTrack" in node &&
    "removeManualKeyframeTrack" in node &&
    "setTimelineDuration" in node &&
    "timelines" in node
  );
}

function toManualTrack(
  bodyId: string,
  field: BakedMotionField,
  keyframes: Array<{ timelinePosition: number; value: number }>,
): ManualKeyframeTrackInput {
  return {
    id: `${MOTION_TRACK_ID_PREFIX}${bodyId}:${field}`,
    baseValue: { type: "FLOAT", value: 0 },
    keyframes: keyframes.map((keyframe) => ({
      timelinePosition: keyframe.timelinePosition,
      easing: BAKE_KEYFRAME_EASING,
      value: { type: "FLOAT", value: keyframe.value },
    })),
  };
}

function applyTrack(
  node: MotionCapableNode,
  bodyId: string,
  field: BakedMotionField,
  keyframes: Array<{ timelinePosition: number; value: number }>,
): void {
  node.applyManualKeyframeTrack(
    { type: "PROPERTY", name: field },
    toManualTrack(bodyId, field, keyframes),
  );
}

export interface MotionBakeAdapter {
  isMotionAvailable(): boolean;
  removeOwnedTracks(
    frame: FrameNode,
    manifest: BakeManifestV1 | null,
  ): void;
  bake(
    frame: FrameNode,
    result: SimulationResult,
    tracks: BodyMotionTracks[],
  ): BakeOutcome;
}

export function createMotionBakeAdapter(): MotionBakeAdapter {
  return {
    isMotionAvailable(): boolean {
      return typeof figma.motion !== "undefined";
    },

    removeOwnedTracks(frame, manifest): void {
      if (!manifest) {
        return;
      }

      const childById = new Map(
        frame.children.map((child) => [child.id, child]),
      );

      for (const [figmaNodeId, fields] of Object.entries(manifest.tracks)) {
        const node = childById.get(figmaNodeId);
        if (!node || !isMotionCapableNode(node)) {
          continue;
        }

        for (const field of fields) {
          node.removeManualKeyframeTrack({ type: "PROPERTY", name: field });
        }
      }
    },

    bake(frame, result, tracks): BakeOutcome {
      if (!this.isMotionAvailable()) {
        return {
          success: false,
          error: "Figma Motion API is unavailable in this editor context.",
        };
      }

      if (tracks.length === 0) {
        return {
          success: false,
          error: "No dynamic bodies to bake.",
        };
      }

      const childById = new Map(
        frame.children.map((child) => [child.id, child]),
      );

      let trackCount = 0;

      try {
        for (const bodyTracks of tracks) {
          const node = childById.get(bodyTracks.figmaNodeId);
          if (!node) {
            return {
              success: false,
              error: `Node "${bodyTracks.figmaNodeId}" was not found in the frame.`,
            };
          }

          if (!isMotionCapableNode(node)) {
            return {
              success: false,
              error: `Node "${node.name}" does not support Motion keyframes.`,
            };
          }

          applyTrack(
            node,
            bodyTracks.bodyId,
            "TRANSLATION_X",
            bodyTracks.translationX,
          );
          applyTrack(
            node,
            bodyTracks.bodyId,
            "TRANSLATION_Y",
            bodyTracks.translationY,
          );
          applyTrack(
            node,
            bodyTracks.bodyId,
            "ROTATION",
            bodyTracks.rotation,
          );
          trackCount += BAKED_MOTION_FIELDS.length;
        }

        if (isMotionCapableNode(frame)) {
          const [timeline] = frame.timelines;
          if (timeline) {
            frame.setTimelineDuration(timeline.id, result.duration);
          }
        }

        return {
          success: true,
          bakedBodyCount: tracks.length,
          trackCount,
          duration: result.duration,
        };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Motion bake failed.";
        return { success: false, error: message };
      }
    },
  };
}

export function createBakeManifestFromTracks(
  sceneFrameId: string,
  tracks: BodyMotionTracks[],
): BakeManifestV1 {
  const manifestTracks: Record<string, BakedMotionField[]> = {};

  for (const bodyTracks of tracks) {
    manifestTracks[bodyTracks.figmaNodeId] = [...BAKED_MOTION_FIELDS];
  }

  return {
    version: 1,
    sceneFrameId,
    tracks: manifestTracks,
  };
}
