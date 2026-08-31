import { describe, expect, it } from "vitest";
import {
  buildKinematicPoseSamples,
  centerPoseFromMotionDeltas,
  centerPoseFromMotionProperties,
  centerPoseGeometryWithOrigin,
  sampleHoldTrack,
  sampleInterpolatedKeyframeValues,
  sampleMotionProperty,
} from "../src/motion/motion-keyframe-math";

describe("motion keyframe math", () => {
  it("samples HOLD tracks between keyframes", () => {
    const keyframes = [
      { timelinePosition: 0, value: 0 },
      { timelinePosition: 1, value: 100 },
    ];

    expect(sampleHoldTrack(keyframes, 0, 0.5)).toBe(0);
    expect(sampleHoldTrack(keyframes, 0, 1.5)).toBe(100);
  });

  it("interpolates linearly between authored keyframes", () => {
    const keyframes = [
      { timelinePosition: 0, value: 0, easing: "LINEAR" as const },
      { timelinePosition: 2, value: 200, easing: "LINEAR" as const },
    ];

    expect(sampleInterpolatedKeyframeValues(keyframes, 1)).toBe(100);
    expect(sampleInterpolatedKeyframeValues(keyframes, 0, "HOLD")).toBe(0);
  });

  it("samples SET tracks as absolute values", () => {
    const binding = {
      baseValue: 0,
      tracks: [
        {
          operation: "SET" as const,
          keyframes: [
            { timelinePosition: 0, value: 0 },
            { timelinePosition: 1, value: 90 },
          ],
        },
      ],
    };

    expect(sampleMotionProperty(binding, 0.5)).toBe(45);
    expect(sampleMotionProperty(binding, 1.5)).toBe(90);
  });

  it("converts motion deltas to center pose and round-trips at t=0", () => {
    const geometry = centerPoseGeometryWithOrigin({
      centerX: 200,
      centerY: 150,
      rotationDegrees: 0,
      width: 100,
      height: 50,
      shape: "rectangle" as const,
    });

    const pose = centerPoseFromMotionDeltas(
      geometry,
      { translationX: [], translationY: [], rotation: [] },
      { translationX: 0, translationY: 0, rotation: 0 },
      0,
    );

    expect(pose.centerX).toBeCloseTo(200);
    expect(pose.centerY).toBeCloseTo(150);
    expect(pose.rotationDegrees).toBeCloseTo(0);
  });

  it("builds moving kinematic samples when keyframes ease linearly", () => {
    const geometry = centerPoseGeometryWithOrigin({
      centerX: 100,
      centerY: 100,
      rotationDegrees: 0,
      width: 80,
      height: 40,
      shape: "rectangle" as const,
    });

    const samples = buildKinematicPoseSamples(
      geometry,
      {
        translationX: {
          baseValue: 0,
          tracks: [
            {
              operation: "OFFSET",
              keyframes: [
                { timelinePosition: 0, value: 0, easing: "LINEAR" },
                { timelinePosition: 2, value: 200, easing: "LINEAR" },
              ],
            },
          ],
        },
        translationY: { baseValue: 0, tracks: [] },
        rotation: { baseValue: 0, tracks: [] },
        source: "manual" as const,
      },
      2,
      60,
    );

    const mid = samples[Math.floor(samples.length / 2)]!;
    expect(mid.centerX).toBeGreaterThan(150);
    expect(mid.centerX).toBeLessThan(250);
    expect(samples.at(-1)!.centerX).toBeGreaterThan(280);
  });

  it("round-trips design pose at t=0 with rotation keyframes present", () => {
    const geometry = centerPoseGeometryWithOrigin({
      centerX: 200,
      centerY: 280,
      rotationDegrees: 0,
      width: 320,
      height: 24,
      shape: "rectangle" as const,
    });

    const tracks = {
      translationX: { baseValue: 0, tracks: [] },
      translationY: { baseValue: 0, tracks: [] },
      rotation: {
        baseValue: 0,
        tracks: [
          {
            operation: "OFFSET" as const,
            keyframes: [
              { timelinePosition: 0, value: 0, easing: "LINEAR" as const },
              { timelinePosition: 1, value: 45, easing: "LINEAR" as const },
            ],
          },
        ],
      },
      source: "manual" as const,
    };

    const pose = centerPoseFromMotionProperties(geometry, tracks, 0);
    expect(pose.centerX).toBeCloseTo(200);
    expect(pose.centerY).toBeCloseTo(280);
    expect(pose.rotationDegrees).toBeCloseTo(0);
  });

  it("keeps center fixed for manual rotation-only tracks", () => {
    const geometry = centerPoseGeometryWithOrigin({
      centerX: 200,
      centerY: 280,
      rotationDegrees: 0,
      width: 320,
      height: 24,
      shape: "rectangle" as const,
    });

    const samples = buildKinematicPoseSamples(
      geometry,
      {
        translationX: { baseValue: 0, tracks: [] },
        translationY: { baseValue: 0, tracks: [] },
        rotation: {
          baseValue: 0,
          tracks: [
            {
              operation: "OFFSET",
              keyframes: [
                { timelinePosition: 0, value: 0, easing: "LINEAR" },
                { timelinePosition: 1, value: 45, easing: "LINEAR" },
              ],
            },
          ],
        },
        source: "manual" as const,
      },
      1,
      60,
    );

    const mid = samples[Math.floor(samples.length / 2)]!;
    expect(mid.rotationDegrees).toBeGreaterThan(10);
    expect(samples.at(-1)!.rotationDegrees).toBeCloseTo(45);
    expect(mid.centerX).toBeCloseTo(200);
    expect(mid.centerY).toBeCloseTo(280);
  });

  it("keeps center fixed for rotation-only tracks from animations source", () => {
    const geometry = centerPoseGeometryWithOrigin({
      centerX: 200,
      centerY: 280,
      rotationDegrees: 0,
      width: 320,
      height: 24,
      shape: "rectangle" as const,
    });

    const tracks = {
      translationX: { baseValue: 0, tracks: [] },
      translationY: { baseValue: 0, tracks: [] },
      rotation: {
        baseValue: 0,
        tracks: [
          {
            operation: "OFFSET" as const,
            keyframes: [
              { timelinePosition: 0, value: 0, easing: "LINEAR" as const },
              { timelinePosition: 1, value: 45, easing: "LINEAR" as const },
            ],
          },
        ],
      },
      source: "animations" as const,
    };

    const mid = centerPoseFromMotionProperties(geometry, tracks, 0.5);
    expect(mid.rotationDegrees).toBeCloseTo(22.5, 1);
    expect(mid.centerX).toBeCloseTo(200);
    expect(mid.centerY).toBeCloseTo(280);
  });

  it("builds kinematic pose samples across duration", () => {
    const geometry = centerPoseGeometryWithOrigin({
      centerX: 100,
      centerY: 100,
      rotationDegrees: 0,
      width: 80,
      height: 40,
      shape: "rectangle" as const,
    });

    const samples = buildKinematicPoseSamples(
      geometry,
      {
        translationX: {
          baseValue: 0,
          tracks: [{ operation: "OFFSET", keyframes: [{ timelinePosition: 0, value: 0 }] }],
        },
        translationY: {
          baseValue: 0,
          tracks: [
            {
              operation: "OFFSET",
              keyframes: [
                { timelinePosition: 0, value: 0 },
                { timelinePosition: 1, value: 50 },
              ],
            },
          ],
        },
        rotation: { baseValue: 0, tracks: [] },
        source: "manual" as const,
      },
      1,
      60,
    );

    expect(samples.length).toBeGreaterThan(1);
    expect(samples[0]!.centerY).toBe(100);
    expect(samples.at(-1)!.centerY).toBe(150);
  });
});
