import { describe, expect, it } from "vitest";
import {
  centerPoseFromMotionProperties,
  centerPoseGeometryWithOrigin,
  motionPropertyBindingHasKeyframes,
  rotationOnlyOriginDelta,
  resolveKinematicMotionTracks,
} from "../src/motion/motion-keyframe-math";
import {
  readKinematicMotionPropertyTracks,
  readKinematicPoseSamplesFromNode,
  readMotionPropertyTracks,
} from "../src/main/motion/motion-keyframe-reader";

type MockMotionNode = SceneNode & {
  manualKeyframeTracks: MotionNodeMixin["manualKeyframeTracks"];
  animations: MotionNodeMixin["animations"];
};

function mockMotionNode(
  manual: MockMotionNode["manualKeyframeTracks"],
  animations: MockMotionNode["animations"] = {},
): MockMotionNode {
  return {
    manualKeyframeTracks: manual,
    animations,
  } as MockMotionNode;
}

function vectorTrack(values: Array<{ t: number; x: number; y: number }>) {
  return {
    id: "translation-xy",
    baseValue: { type: "VECTOR" as const, value: { x: 0, y: 0 } },
    keyframes: values.map((entry) => ({
      id: `kf-${entry.t}`,
      timelinePosition: entry.t,
      easing: { type: "LINEAR" as const },
      value: { type: "VECTOR" as const, value: { x: entry.x, y: entry.y } },
    })),
  };
}

function floatTrack(values: Array<{ t: number; value: number }>) {
  return {
    id: "rotation",
    baseValue: { type: "FLOAT" as const, value: 0 },
    keyframes: values.map((entry) => ({
      id: `kf-${entry.t}`,
      timelinePosition: entry.t,
      easing: { type: "LINEAR" as const },
      value: { type: "FLOAT" as const, value: entry.value },
    })),
  };
}

function composedRotationTrack(values: Array<{ t: number; value: number }>) {
  return {
    baseValue: { type: "FLOAT" as const, value: 0 },
    timelineDuration: 1,
    tracks: [
      {
        id: "anim-rotation",
        keyframeOperation: "OFFSET" as const,
        keyframes: values.map((entry) => ({
          id: `kf-${entry.t}`,
          timelinePosition: entry.t,
          easing: { type: "LINEAR" as const },
          value: { type: "FLOAT" as const, value: entry.value },
        })),
      },
    ],
  };
}

function composedDerivedTranslationTrack(
  values: Array<{ t: number; x: number; y: number }>,
) {
  return {
    baseValue: { type: "VECTOR" as const, value: { x: 0, y: 0 } },
    timelineDuration: 1,
    tracks: [
      {
        id: "anim-translation-xy",
        keyframeOperation: "OFFSET" as const,
        keyframes: values.map((entry) => ({
          id: `kf-${entry.t}`,
          timelinePosition: entry.t,
          easing: { type: "LINEAR" as const },
          value: { type: "VECTOR" as const, value: { x: entry.x, y: entry.y } },
        })),
      },
    ],
  };
}

function composedFloatAnimationTrack(
  values: Array<{ t: number; value: number }>,
  operation: "OFFSET" | "SET" = "OFFSET",
) {
  return {
    baseValue: { type: "FLOAT" as const, value: 0 },
    timelineDuration: 1,
    tracks: [
      {
        id: "anim-float",
        keyframeOperation: operation,
        keyframes: values.map((entry) => ({
          id: `kf-${entry.t}`,
          timelinePosition: entry.t,
          easing: { type: "LINEAR" as const },
          value: { type: "FLOAT" as const, value: entry.value },
        })),
      },
    ],
  };
}

describe("readMotionPropertyTracks", () => {
  const geometry = centerPoseGeometryWithOrigin({
    centerX: 200,
    centerY: 280,
    rotationDegrees: 0,
    width: 320,
    height: 24,
    shape: "rectangle" as const,
  });

  it("strips pivot-only composed translation for kinematic rotation playback", () => {
    const rotationBinding = {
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
    };
    const derivedAtEnd = rotationOnlyOriginDelta(geometry, rotationBinding, 1);

    const node = mockMotionNode(
      {
        ROTATION: floatTrack([
          { t: 0, value: 0 },
          { t: 1, value: 45 },
        ]),
      },
      {
        ROTATION: composedRotationTrack([
          { t: 0, value: 0 },
          { t: 1, value: 45 },
        ]),
        TRANSLATION_XY: composedDerivedTranslationTrack([
          { t: 0, x: 0, y: 0 },
          { t: 1, x: derivedAtEnd.x, y: derivedAtEnd.y },
        ]),
      },
    );

    const tracks = resolveKinematicMotionTracks(
      geometry,
      readKinematicMotionPropertyTracks(node)!,
    );
    expect(tracks.source).toBe("animations");
    expect(
      tracks.translationX.tracks.every((track) => track.keyframes.length === 0),
    ).toBe(true);
    expect(
      tracks.translationY.tracks.every((track) => track.keyframes.length === 0),
    ).toBe(true);

    const mid = centerPoseFromMotionProperties(geometry, tracks, 0.5);
    expect(mid.centerX).toBeCloseTo(200);
    expect(mid.centerY).toBeCloseTo(280);
    expect(mid.rotationDegrees).toBeCloseTo(22.5, 1);
  });

  it("uses animations position when manual rotation exists without manual translation", () => {
    const node = mockMotionNode(
      {
        ROTATION: floatTrack([
          { t: 0, value: 0 },
          { t: 1, value: 15 },
        ]),
      },
      {
        ROTATION: composedRotationTrack([
          { t: 0, value: 0 },
          { t: 1, value: 15 },
        ]),
        TRANSLATION_XY: composedDerivedTranslationTrack([
          { t: 0, x: 0, y: 0 },
          { t: 1, x: 0, y: -80 },
        ]),
      },
    );

    const samples = readKinematicPoseSamplesFromNode(node, geometry, 1, 60)!;
    const end = samples.at(-1)!;

    expect(end.centerY).toBeLessThan(geometry.centerY - 50);
    expect(end.rotationDegrees).toBeCloseTo(15, 1);
  });

  it("prefers manual TRANSLATION_XY over composed animations translation", () => {
    const node = mockMotionNode(
      {
        TRANSLATION_XY: vectorTrack([
          { t: 0, x: 0, y: 0 },
          { t: 1, x: 120, y: 40 },
        ]),
        ROTATION: floatTrack([
          { t: 0, value: 0 },
          { t: 1, value: 20 },
        ]),
      },
      {
        TRANSLATION_XY: composedDerivedTranslationTrack([
          { t: 0, x: 0, y: 0 },
          { t: 1, x: 5, y: 5 },
        ]),
        ROTATION: composedRotationTrack([
          { t: 0, value: 0 },
          { t: 1, value: 20 },
        ]),
      },
    );

    const tracks = readMotionPropertyTracks(node)!;
    const end = centerPoseFromMotionProperties(geometry, tracks, 1);

    expect(end.centerX - geometry.centerX).toBeGreaterThan(100);
    expect(Math.abs(end.centerY - geometry.centerY)).toBeGreaterThan(10);
    expect(end.rotationDegrees).toBeCloseTo(20, 1);
  });

  it("readKinematicMotionPropertyTracks uses composed separate TRANSLATION_X/Y when manual has no translation", () => {
    const node = mockMotionNode(
      {
        ROTATION: floatTrack([
          { t: 0, value: 0 },
          { t: 1, value: 20 },
        ]),
      },
      {
        TRANSLATION_X: composedFloatAnimationTrack([
          { t: 0, value: 0 },
          { t: 1, value: 120 },
        ]),
        TRANSLATION_Y: composedFloatAnimationTrack([
          { t: 0, value: 0 },
          { t: 1, value: 40 },
        ]),
        ROTATION: composedRotationTrack([
          { t: 0, value: 0 },
          { t: 1, value: 20 },
        ]),
      },
    );

    const tracks = resolveKinematicMotionTracks(
      geometry,
      readKinematicMotionPropertyTracks(node)!,
    );
    expect(tracks.source).toBe("animations");
    const end = centerPoseFromMotionProperties(geometry, tracks, 1);

    expect(end.centerX - geometry.centerX).toBeGreaterThan(100);
    expect(Math.abs(end.centerY - geometry.centerY)).toBeGreaterThan(10);
    expect(end.rotationDegrees).toBeCloseTo(20, 1);
  });

  it("prefers manual separate TRANSLATION_X/Y for kinematic center motion", () => {
    const node = mockMotionNode(
      {
        TRANSLATION_X: floatTrack([
          { t: 0, value: 0 },
          { t: 1, value: 120 },
        ]),
        TRANSLATION_Y: floatTrack([
          { t: 0, value: 0 },
          { t: 1, value: 40 },
        ]),
        ROTATION: floatTrack([
          { t: 0, value: 0 },
          { t: 1, value: 20 },
        ]),
      },
      {
        TRANSLATION_X: composedFloatAnimationTrack([
          { t: 0, value: 0 },
          { t: 1, value: 5 },
        ]),
        TRANSLATION_Y: composedFloatAnimationTrack([
          { t: 0, value: 0 },
          { t: 1, value: 5 },
        ]),
        ROTATION: composedRotationTrack([
          { t: 0, value: 0 },
          { t: 1, value: 20 },
        ]),
      },
    );

    const tracks = resolveKinematicMotionTracks(
      geometry,
      readKinematicMotionPropertyTracks(node)!,
    );
    expect(tracks.source).toBe("manual");
    const end = centerPoseFromMotionProperties(geometry, tracks, 1);

    expect(end.centerX - geometry.centerX).toBeGreaterThan(100);
    expect(Math.abs(end.centerY - geometry.centerY)).toBeGreaterThan(10);
    expect(end.rotationDegrees).toBeCloseTo(20, 1);
  });

  it("falls back to manual separate TRANSLATION_X/Y when animations are empty", () => {
    const node = mockMotionNode({
      TRANSLATION_X: floatTrack([
        { t: 0, value: 0 },
        { t: 1, value: 120 },
      ]),
      TRANSLATION_Y: floatTrack([
        { t: 0, value: 0 },
        { t: 1, value: 40 },
      ]),
      ROTATION: floatTrack([
        { t: 0, value: 0 },
        { t: 1, value: 20 },
      ]),
    });

    const tracks = readKinematicMotionPropertyTracks(node)!;
    expect(tracks.source).toBe("manual");
    const end = centerPoseFromMotionProperties(
      geometry,
      resolveKinematicMotionTracks(geometry, tracks),
      1,
    );

    expect(end.centerX - geometry.centerX).toBeGreaterThan(100);
    expect(Math.abs(end.centerY - geometry.centerY)).toBeGreaterThan(10);
  });

  it("moves center down when TRANSLATION_Y origin delta increases", () => {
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
      source: "manual" as const,
    };

    const end = centerPoseFromMotionProperties(geometry, tracks, 1);
    expect(end.centerY).toBeGreaterThan(geometry.centerY + 70);
    expect(end.centerX).toBeCloseTo(geometry.centerX);
  });
});
