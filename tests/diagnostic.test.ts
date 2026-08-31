import { describe, expect, it } from "vitest";
import {
  buildSimulationDiagnosticReport,
  formatDiagnosticReport,
  hasRotationDiscontinuity,
  maxAbsAngularVelocity,
} from "../src/bake/simulation-diagnostic";
import { buildBodyMotionTracks } from "../src/bake/keyframe-builder";
import {
  degreesToRadians,
  figmaRotationToMatterAngle,
  matterAngleToContinuousFigmaDegrees,
  matterBodyToTransform,
} from "../src/physics/coordinates/coordinate-converter";
import {
  effectiveAccelerationPxPerSec2,
  figmaGravityToEngine,
  GRAVITY_UNITS_TO_PX_PER_SEC2,
  MATTER_GRAVITY_SCALE,
} from "../src/physics/coordinates/gravity-config";
import {
  figmaNodeToPhysicsTransform,
  physicsTransformFromCenter,
  physicsTransformToFigmaOrigin,
  physicsTransformToTopLeft,
  topLeftToPhysicsTransform,
} from "../src/physics/coordinates/physics-transform";
import type { FigmaNodeGeometry } from "../src/physics/coordinates/types";
import { createVerticalDropDiagnostic } from "../src/physics/simulation/diagnostic-scenario";
import { runSimulation } from "../src/physics/simulation/simulator";

describe("gravity unit model", () => {
  it("passes UI gravity to Matter 1:1 with documented scale", () => {
    expect(figmaGravityToEngine({ x: 0, y: 1 })).toEqual({ x: 0, y: 1 });
    expect(MATTER_GRAVITY_SCALE).toBe(0.001);
    expect(GRAVITY_UNITS_TO_PX_PER_SEC2).toBe(1000);
    expect(effectiveAccelerationPxPerSec2(1)).toBe(1000);
    expect(effectiveAccelerationPxPerSec2(3)).toBe(3000);
  });
});

describe("continuous rotation", () => {
  it("preserves angles across the ±180° boundary in matterBodyToTransform", () => {
    const angles = [170, 175, 179, 181, 185, 190];
    const rotations = angles.map((deg) =>
      matterBodyToTransform(0, 0, figmaRotationToMatterAngle(deg)).rotation,
    );
    for (let i = 0; i < angles.length; i += 1) {
      expect(rotations[i]).toBeCloseTo(angles[i], 5);
    }
  });

  it("does not wrap continuous degrees helper", () => {
    expect(matterAngleToContinuousFigmaDegrees(figmaRotationToMatterAngle(180))).toBeCloseTo(180);
    expect(matterAngleToContinuousFigmaDegrees(figmaRotationToMatterAngle(360))).toBeCloseTo(360);
  });

  it("detects wrap discontinuities in sample series", () => {
    expect(
      hasRotationDiscontinuity([
        { rotation: 179 },
        { rotation: -179 },
      ]),
    ).toBe(true);
    expect(
      hasRotationDiscontinuity([
        { rotation: 179 },
        { rotation: 181 },
      ]),
    ).toBe(false);
  });
});

describe("physics transform conversions", () => {
  const geometry: FigmaNodeGeometry = {
    figmaNodeId: "node-1",
    topLeft: { x: 100, y: 50 },
    size: { width: 40, height: 20 },
    center: { x: 120, y: 60 },
    rotationDegrees: 35,
    corners: [],
  };

  it("converts figma geometry to physics transform", () => {
    const physics = figmaNodeToPhysicsTransform(geometry);
    expect(physics.centerX).toBe(120);
    expect(physics.centerY).toBe(60);
    expect(physics.width).toBe(40);
    expect(physics.height).toBe(20);
    expect(physics.rotationDegrees).toBe(35);
  });

  it("round-trips center through top-left", () => {
    const physics = physicsTransformFromCenter(
      { x: 200, y: 100 },
      80,
      80,
      0,
    );
    const topLeft = physicsTransformToTopLeft(physics);
    const roundTrip = topLeftToPhysicsTransform(topLeft, 80, 80, 0);
    expect(roundTrip.centerX).toBeCloseTo(200);
    expect(roundTrip.centerY).toBeCloseTo(100);
  });

  it("derives transform origin from physics transform", () => {
    const physics = physicsTransformFromCenter(
      { x: 200, y: 100 },
      80,
      80,
      0,
    );
    expect(physicsTransformToFigmaOrigin(physics)).toEqual({ x: 160, y: 60 });
  });
});

describe("vertical drop diagnostic", () => {
  it("falls straight down with constant X and zero rotation", () => {
    const result = runSimulation(createVerticalDropDiagnostic());
    const box = result.bodies.box!;
    const initialX = box.initialTransform.x;

    for (const sample of box.samples) {
      expect(sample.x).toBeCloseTo(initialX, 0);
      expect(Math.abs(sample.rotation)).toBeLessThan(0.01);
    }

    expect(maxAbsAngularVelocity(box)).toBeLessThan(0.001);
    expect(hasRotationDiscontinuity(box.samples)).toBe(false);

    const finalY = box.samples[box.samples.length - 1].y;
    expect(finalY).toBeGreaterThan(box.initialTransform.y);
    expect(finalY).toBeLessThan(280);
  });

  it("accelerates downward under gravity", () => {
    const result = runSimulation(
      createVerticalDropDiagnostic({ duration: 0.5, fps: 60 }),
    );
    const box = result.bodies.box!;
    const mid = box.samples[30]!;
    const late = box.samples[box.samples.length - 1]!;

    expect(mid.vy).toBeGreaterThan(0);
    expect(late.vy).toBeGreaterThanOrEqual(mid.vy);
  });

  it("records simulation metadata independent of Motion", () => {
    const result = runSimulation(createVerticalDropDiagnostic());
    expect(result.sampleIntervalMs).toBeCloseTo(1000 / 60);
    expect(result.physicsStepMs).toBeGreaterThan(0);
    expect(result.bodies.box!.samples[0]).toMatchObject({
      vx: 0,
      vy: expect.any(Number),
      angularVelocity: expect.any(Number),
      angleRadians: expect.any(Number),
    });
  });
});

describe("simulation vs motion bake diagnostic", () => {
  it("preserves rotation trajectory through the bake adapter math", () => {
    const result = runSimulation(createVerticalDropDiagnostic());
    const box = result.bodies.box!;
    const tracks = buildBodyMotionTracks(box);
    const report = buildSimulationDiagnosticReport(result, new Set(["box-node"]));

    expect(report.bodies).toHaveLength(1);
    expect(report.bodies[0].simulationFirst[0].rotation).toBeCloseTo(0);
    expect(report.bodies[0].motionBakeFirst[0].rotation).toBeCloseTo(0);

    for (let i = 0; i < box.samples.length; i += 1) {
      expect(tracks.rotation[i].value).toBeCloseTo(
        box.samples[i].rotation - box.samples[0].rotation,
      );
    }

    expect(formatDiagnosticReport(report)).toContain("Simulation (first)");
    expect(formatDiagnosticReport(report)).toContain("Motion bake (first)");
  });
});

describe("simple collision", () => {
  it("does not acquire angular velocity when landing on a horizontal floor", () => {
    const result = runSimulation(createVerticalDropDiagnostic({ duration: 2 }));
    const box = result.bodies.box!;

    const afterContact = box.samples.filter((sample) => sample.y > 250);
    expect(afterContact.length).toBeGreaterThan(0);

    for (const sample of afterContact) {
      expect(Math.abs(sample.angularVelocity)).toBeLessThan(0.001);
      expect(Math.abs(sample.rotation)).toBeLessThan(0.01);
    }
  });
});
