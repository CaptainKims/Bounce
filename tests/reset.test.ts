import { describe, expect, it } from "vitest";
import { BAKED_MOTION_FIELDS } from "../src/bake/bake-manifest";
import { removeOwnedPluginMotionTracksForReset } from "../src/main/motion/motion-track-cleanup";
import { MOTION_TRACK_ID_PREFIX } from "../src/shared/constants";

function createTrack(id: string) {
  return { id, keyframes: [] };
}

function createMockMotionChild(
  id: string,
  tracks: Partial<Record<(typeof BAKED_MOTION_FIELDS)[number], { id: string }>>,
) {
  const manualKeyframeTracks = { ...tracks };
  return {
    id,
    name: id,
    manualKeyframeTracks,
    removeManualKeyframeTrack(binding: { name: string }) {
      delete manualKeyframeTracks[binding.name as keyof typeof manualKeyframeTracks];
    },
  } as unknown as SceneNode;
}

describe("physics motion cleanup", () => {
  it("targets translation and rotation fields", () => {
    expect(BAKED_MOTION_FIELDS).toEqual([
      "TRANSLATION_X",
      "TRANSLATION_Y",
      "ROTATION",
    ]);
  });
});

describe("removeOwnedPluginMotionTracksForReset", () => {
  it("deduplicates manifest and prefix track removal", () => {
    const child = createMockMotionChild("node-1", {
      TRANSLATION_X: createTrack(`${MOTION_TRACK_ID_PREFIX}body-1:TRANSLATION_X`),
      TRANSLATION_Y: createTrack(`${MOTION_TRACK_ID_PREFIX}body-1:TRANSLATION_Y`),
      ROTATION: createTrack(`${MOTION_TRACK_ID_PREFIX}body-1:ROTATION`),
    });

    const frame = { children: [child] } as unknown as FrameNode;
    const removed = removeOwnedPluginMotionTracksForReset(frame, {
      version: 1,
      sceneFrameId: "frame-1",
      tracks: {
        "node-1": ["TRANSLATION_X", "TRANSLATION_Y", "ROTATION"],
      },
    });

    expect(removed).toBe(3);
    expect(Object.keys(child.manualKeyframeTracks)).toHaveLength(0);
  });
});

describe("executeReset", () => {
  it("is exported from reset-service", async () => {
    const module = await import("../src/main/bake/reset-service");
    expect(typeof module.executeReset).toBe("function");
  });
});
