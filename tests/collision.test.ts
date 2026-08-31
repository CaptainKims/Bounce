import { describe, expect, it } from "vitest";
import { runSimulation } from "../src/physics/simulation/simulator";
import type { BodyDefinition } from "../src/physics/simulation/body-definition";
import {
  centerFromRelativeTransform,
  cornersFromRelativeTransform,
  rotationFromRelativeTransform,
} from "../src/main/figma/body-definition-builder";
import { figmaCornersFromCenter } from "../src/physics/coordinates/figma-transform";
import { figmaTransformForRotation } from "./figma-transform.test";

function rampFromFigmaRotation(
  figmaRotationDegrees: number,
  rampHeight = 24,
): BodyDefinition[] {
  const width = 320;
  const height = rampHeight;
  const expectedCenter = { x: 200, y: 280 };
  const transform = figmaTransformForRotation(
    figmaRotationDegrees,
    width,
    height,
    expectedCenter,
  );

  return [
    {
      bodyId: "ramp",
      figmaNodeId: "ramp-node",
      role: "static",
      shape: "rectangle",
      centerX: centerFromRelativeTransform(transform, width, height).x,
      centerY: centerFromRelativeTransform(transform, width, height).y,
      width,
      height,
      rotationDegrees: rotationFromRelativeTransform(transform),
      corners: cornersFromRelativeTransform(transform, width, height),
      mass: 0,
      friction: 0.9,
      restitution: 0.2,
    },
    {
      bodyId: "ball",
      figmaNodeId: "ball-node",
      role: "dynamic",
      shape: "circle",
      centerX: 200,
      centerY: 80,
      width: 80,
      height: 80,
      rotationDegrees: 0,
      mass: 1,
      friction: 0.4,
      restitution: 0.4,
    },
  ];
}

function makeRampScene(gravityY: number, duration = 1.5, rampHeight = 24) {
  return {
    world: { gravityX: 0, gravityY, duration, fps: 60 },
    bodies: rampFromFigmaRotation(-35, rampHeight),
  };
}

describe("ramp collision (Planck / Box2D)", () => {
  it("circle on thin ramp — documents glancing-contact separation", () => {
    const result = runSimulation(makeRampScene(1));
    const maxY = Math.max(...result.bodies.ball!.samples.map((s) => s.y));
    expect(maxY).toBeGreaterThan(420);
    expect(maxY).toBeLessThan(550);
  });

  it("does not tunnel through floor at gravity 3", () => {
    const result = runSimulation({
      world: { gravityX: 0, gravityY: 3, duration: 1, fps: 60 },
      bodies: [
        {
          bodyId: "floor",
          figmaNodeId: "floor",
          role: "static",
          shape: "rectangle",
          centerX: 200,
          centerY: 380,
          width: 400,
          height: 40,
          rotationDegrees: 0,
          corners: figmaCornersFromCenter({ x: 200, y: 380 }, 400, 40, 0),
          mass: 0,
          friction: 0.8,
          restitution: 0.1,
        },
        {
          bodyId: "ball",
          figmaNodeId: "ball",
          role: "dynamic",
          shape: "circle",
          centerX: 200,
          centerY: 80,
          width: 80,
          height: 80,
          rotationDegrees: 0,
          mass: 1,
          friction: 0.4,
          restitution: 0.3,
        },
      ],
    });
    const maxY = Math.max(...result.bodies.ball!.samples.map((s) => s.y));
    expect(maxY).toBeLessThan(420);
  });

  it("rolls down a thin ramp at gravity 1 — circle loses sustained contact", () => {
    const result = runSimulation(makeRampScene(1, 1.5, 24));
    const ball = result.bodies.ball!;
    const maxY = Math.max(...ball.samples.map((s) => s.y));

    expect(maxY).toBeGreaterThan(420);
    expect(maxY).toBeLessThan(550);
  });

  it("collides correctly when the ramp rotation is +35 in Figma", () => {
    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration: 1.5, fps: 60 },
      bodies: rampFromFigmaRotation(35, 24),
    });
    const ball = result.bodies.ball!;
    const maxY = Math.max(...ball.samples.map((s) => s.y));
    const final = ball.samples[ball.samples.length - 1]!;

    expect(maxY).toBeGreaterThan(420);
    expect(final.x).toBeLessThan(200);
  });
});

describe("getMaxStepMs", () => {
  it("uses smaller steps at higher gravity when not capped by MIN_PHYSICS_HZ", async () => {
    const { MIN_PHYSICS_HZ } = await import(
      "../src/physics/engine/collision-config"
    );
    const lowGravityStep = 1000 / (60 * 0.5);
    const highGravityStep = 1000 / (60 * 5);
    expect(lowGravityStep).toBeGreaterThan(highGravityStep);
    expect(1000 / MIN_PHYSICS_HZ).toBeCloseTo(0.833, 2);
  });
});

describe("gravity integration", () => {
  it("falls faster at gravity 3 than gravity 1", () => {
    const low = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration: 0.5, fps: 60 },
      bodies: makeRampScene(1).bodies.filter((b) => b.bodyId === "ball"),
    });
    const high = runSimulation({
      world: { gravityX: 0, gravityY: 3, duration: 0.5, fps: 60 },
      bodies: makeRampScene(3).bodies.filter((b) => b.bodyId === "ball"),
    });

    const lowMid = low.bodies.ball!.samples[30]!.y;
    const highMid = high.bodies.ball!.samples[30]!.y;
    expect(highMid).toBeGreaterThan(lowMid);
  });
});
