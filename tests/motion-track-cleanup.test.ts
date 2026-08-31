import { describe, expect, it } from "vitest";
import { MOTION_TRACK_ID_PREFIX } from "../src/shared/constants";
import {
  isMotionCapableNode,
  removeAllPhysicsMotionTracks,
  removeOwnedPluginMotionTracks,
} from "../src/main/motion/motion-track-cleanup";

function mockMotionNode(
  tracks: Record<string, { id: string } | undefined>,
): SceneNode & {
  removeManualKeyframeTrack: (target: { type: "PROPERTY"; name: string }) => void;
  manualKeyframeTracks: Record<string, { id: string } | undefined>;
} {
  const manualKeyframeTracks = { ...tracks };
  return {
    id: "node-1",
    removeManualKeyframeTrack(target) {
      delete manualKeyframeTracks[target.name];
    },
    manualKeyframeTracks,
  } as unknown as SceneNode & {
    removeManualKeyframeTrack: (target: {
      type: "PROPERTY";
      name: string;
    }) => void;
    manualKeyframeTracks: Record<string, { id: string } | undefined>;
  };
}

function mockFrame(children: SceneNode[]): FrameNode {
  return { children } as FrameNode;
}

describe("motion track cleanup", () => {
  it("removeOwnedPluginMotionTracks keeps user-authored tracks", () => {
    const userRotation = { id: "user-rotation-track" };
    const pluginRotation = {
      id: `${MOTION_TRACK_ID_PREFIX}ball:ROTATION`,
    };
    const userTranslationXY = { id: "user-translation-xy" };
    const node = mockMotionNode({
      ROTATION: userRotation,
      TRANSLATION_X: pluginRotation,
      TRANSLATION_XY: userTranslationXY,
    });

    expect(isMotionCapableNode(node)).toBe(true);

    const frame = mockFrame([node]);
    const removed = removeOwnedPluginMotionTracks(frame);

    expect(removed).toBe(1);
    expect(node.manualKeyframeTracks.ROTATION).toBe(userRotation);
    expect(node.manualKeyframeTracks.TRANSLATION_X).toBeUndefined();
    expect(node.manualKeyframeTracks.TRANSLATION_XY).toBe(userTranslationXY);
  });

  it("removeAllPhysicsMotionTracks removes user rotation but not TRANSLATION_XY", () => {
    const userRotation = { id: "user-rotation-track" };
    const userTranslationXY = { id: "user-translation-xy" };
    const node = mockMotionNode({
      ROTATION: userRotation,
      TRANSLATION_XY: userTranslationXY,
    });

    const frame = mockFrame([node]);
    const removed = removeAllPhysicsMotionTracks(frame);

    expect(removed).toBe(1);
    expect(node.manualKeyframeTracks.ROTATION).toBeUndefined();
    expect(node.manualKeyframeTracks.TRANSLATION_XY).toBe(userTranslationXY);
  });
});
