import { describe, expect, it } from "vitest";
import {
  buildKinematicPoseSamples,
  centerPoseGeometryWithOrigin,
  designTimeCenterPoseGeometry,
  resolveKinematicMotionTracks,
} from "../src/motion/motion-keyframe-math";

describe("designTimeCenterPoseGeometry", () => {
  const geometry = centerPoseGeometryWithOrigin({
    centerX: 300,
    centerY: 400,
    rotationDegrees: 0,
    width: 320,
    height: 24,
    shape: "rectangle" as const,
  });

  const tracks = {
    translationX: { baseValue: 0, tracks: [] },
    translationY: {
      baseValue: 0,
      tracks: [
        {
          operation: "OFFSET" as const,
          keyframes: [
            { timelinePosition: 0, value: 0, easing: "LINEAR" as const },
            { timelinePosition: 1, value: 80, easing: "LINEAR" as const },
          ],
        },
      ],
    },
    rotation: { baseValue: 0, tracks: [] },
    source: "animations" as const,
  };

  it("recovers design-time center from a scrubbed playhead pose", () => {
    const designCenterY = 320;
    const scrubbed = centerPoseGeometryWithOrigin({
      centerX: 300,
      centerY: designCenterY + 80,
      rotationDegrees: 0,
      width: 320,
      height: 24,
      shape: "rectangle" as const,
    });
    const design = designTimeCenterPoseGeometry(scrubbed, tracks, 1);
    const resolved = resolveKinematicMotionTracks(design, tracks);
    const samples = buildKinematicPoseSamples(design, resolved, 1, 60);

    expect(design.centerY).toBeCloseTo(designCenterY, 1);
    expect(samples.at(-1)!.centerY).toBeCloseTo(scrubbed.centerY, 1);
  });
});
