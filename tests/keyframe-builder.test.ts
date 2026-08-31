import { describe, expect, it } from "vitest";
import {
  createEmptyBakeManifest,
  parseBakeManifest,
  serializeBakeManifest,
} from "../src/bake/bake-manifest";
import {
  buildBodyMotionTracks,
  buildMotionTracksForDynamicBodies,
} from "../src/bake/keyframe-builder";
import type { BodySimulationSamples, PhysicsSample } from "../src/bake/simulation-result";
import {
  centerPoseFromMotionProperties,
  type MotionPropertyTracks,
} from "../src/motion/motion-keyframe-math";

function makeSample(
  partial: Pick<PhysicsSample, "time" | "x" | "y" | "rotation"> &
    Partial<PhysicsSample>,
): PhysicsSample {
  return {
    angleRadians: 0,
    vx: 0,
    vy: 0,
    angularVelocity: 0,
    ...partial,
  };
}

function motionTracksFromBake(
  body: BodySimulationSamples,
  tracks: ReturnType<typeof buildBodyMotionTracks>,
): MotionPropertyTracks {
  const toBinding = (keyframes: Array<{ timelinePosition: number; value: number }>) => ({
    baseValue: 0,
    tracks: [
      {
        operation: "OFFSET" as const,
        keyframes: keyframes.map((keyframe) => ({
          timelinePosition: keyframe.timelinePosition,
          value: keyframe.value,
          easing: "HOLD" as const,
        })),
      },
    ],
  });

  return {
    translationX: toBinding(tracks.translationX),
    translationY: toBinding(tracks.translationY),
    rotation: toBinding(tracks.rotation),
    source: "manual",
  };
}

function makeBody(overrides?: Partial<BodySimulationSamples>): BodySimulationSamples {
  return {
    bodyId: "body-1",
    figmaNodeId: "node-1",
    role: "dynamic",
    shape: "rectangle",
    width: 40,
    height: 40,
    initialTransform: { time: 0, x: 100, y: 50, rotation: 0 },
    samples: [
      makeSample({ time: 0, x: 100, y: 50, rotation: 0 }),
      makeSample({ time: 0.5, x: 100, y: 150, rotation: 0 }),
      makeSample({ time: 1, x: 100, y: 120, rotation: -5 }),
    ],
    ...overrides,
  };
}

describe("buildBodyMotionTracks", () => {
  it("builds translation/rotation deltas from the initial transform", () => {
    const tracks = buildBodyMotionTracks(makeBody());

    expect(tracks.translationX[0].value).toBe(0);
    expect(tracks.translationY[0].value).toBe(0);
    expect(tracks.rotation[0].value).toBe(0);
    expect(tracks.translationY[1].value).toBe(100);
    expect(tracks.rotation[1].value).toBe(0);
  });

  it("uses center deltas for manual translation tracks", () => {
    const body = makeBody({
      samples: [
        makeSample({ time: 0, x: 100, y: 50, rotation: 0 }),
        makeSample({ time: 0.5, x: 120, y: 80, rotation: 90 }),
      ],
    });
    const tracks = buildBodyMotionTracks(body);

    expect(tracks.translationX[1].value).toBe(20);
    expect(tracks.translationY[1].value).toBe(30);
    expect(tracks.rotation[1].value).toBe(90);

    const geometry = {
      shape: body.shape,
      centerX: 100,
      centerY: 50,
      originX: 80,
      originY: 30,
      width: body.width,
      height: body.height,
      rotationDegrees: 0,
    };
    const motionTracks = motionTracksFromBake(body, tracks);
    const end = centerPoseFromMotionProperties(geometry, motionTracks, 0.5);

    expect(end.centerX).toBeCloseTo(120, 3);
    expect(end.centerY).toBeCloseTo(80, 3);
    expect(end.rotationDegrees).toBeCloseTo(90, 3);
  });

  it("bakes spin for circle bodies without drifting center", () => {
    const body = makeBody({
      shape: "circle",
      width: 80,
      height: 80,
      samples: [
        makeSample({ time: 0, x: 200, y: 80, rotation: 0 }),
        makeSample({ time: 0.5, x: 220, y: 200, rotation: 45 }),
        makeSample({ time: 1, x: 240, y: 280, rotation: 90 }),
      ],
    });
    const tracks = buildBodyMotionTracks(body);
    const initial = body.samples[0]!;
    const geometry = {
      shape: body.shape,
      centerX: initial.x,
      centerY: initial.y,
      originX: initial.x - body.width / 2,
      originY: initial.y - body.height / 2,
      width: body.width,
      height: body.height,
      rotationDegrees: initial.rotation,
    };
    const motionTracks = motionTracksFromBake(body, tracks);

    expect(tracks.rotation[1]?.value).toBe(45);
    expect(tracks.rotation[2]?.value).toBe(90);
    expect(tracks.translationX[1]?.value).toBe(20);
    expect(tracks.translationY[1]?.value).toBe(120);

    for (const sample of body.samples.slice(1)) {
      const queryTime =
        sample.time >= 1 ? sample.time : sample.time + 0.0001;
      const pose = centerPoseFromMotionProperties(
        geometry,
        motionTracks,
        queryTime,
      );

      expect(pose.centerX).toBeCloseTo(sample.x, 2);
      expect(pose.centerY).toBeCloseTo(sample.y, 2);
    }
  });

  it("only includes dynamic bodies in the filtered set", () => {
    const bodies = {
      a: makeBody({ bodyId: "a", figmaNodeId: "dynamic-node" }),
      b: makeBody({ bodyId: "b", figmaNodeId: "static-node" }),
    };

    const tracks = buildMotionTracksForDynamicBodies(
      bodies,
      new Set(["dynamic-node"]),
    );

    expect(tracks).toHaveLength(1);
    expect(tracks[0].figmaNodeId).toBe("dynamic-node");
  });
});

describe("bake manifest", () => {
  it("round-trips through JSON", () => {
    const manifest = createEmptyBakeManifest("frame-1");
    manifest.tracks["node-1"] = ["TRANSLATION_X", "TRANSLATION_Y", "ROTATION"];

    const parsed = parseBakeManifest(serializeBakeManifest(manifest));
    expect(parsed).toEqual(manifest);
  });
});
