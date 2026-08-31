import { describe, expect, it } from "vitest";
import {
  centerFromRelativeTransform,
  cornersFromRelativeTransform,
  rotationFromRelativeTransform,
} from "../src/main/figma/body-definition-builder";
import { runSimulation } from "../src/physics/simulation/simulator";
import type { BodyDefinition } from "../src/physics/simulation/body-definition";
import { figmaTransformForRotation } from "./figma-transform.test";

describe("centerFromRelativeTransform", () => {
  it("returns frame-local center for an unrotated node", () => {
    const transform: Transform = [
      [1, 0, 100],
      [0, 1, 50],
    ];

    const center = centerFromRelativeTransform(transform, 200, 100);
    expect(center).toEqual({ x: 200, y: 100 });
  });

  it("returns frame-local center for a rotated node", () => {
    const width = 320;
    const height = 24;
    const expectedCenter = { x: 200, y: 280 };
    const transform = figmaTransformForRotation(-35, width, height, expectedCenter);

    const center = centerFromRelativeTransform(transform, width, height);
    expect(center.x).toBeCloseTo(expectedCenter.x, 4);
    expect(center.y).toBeCloseTo(expectedCenter.y, 4);
    expect(rotationFromRelativeTransform(transform)).toBeCloseTo(-35, 4);
  });
});

describe("rotated static collision", () => {
  it("stops a circle from falling through a rotated static ramp", () => {
    const transform = figmaTransformForRotation(35, 320, 24, {
      x: 200,
      y: 280,
    });
    const bodies: BodyDefinition[] = [
      {
        bodyId: "ramp",
        figmaNodeId: "ramp-node",
        role: "static",
        shape: "rectangle",
        centerX: centerFromRelativeTransform(transform, 320, 24).x,
        centerY: centerFromRelativeTransform(transform, 320, 24).y,
        width: 320,
        height: 24,
        rotationDegrees: rotationFromRelativeTransform(transform),
        corners: cornersFromRelativeTransform(transform, 320, 24),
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

    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration: 1.5, fps: 60 },
      bodies,
    });

    const ball = result.bodies.ball!;
    const maxY = Math.max(...ball.samples.map((sample) => sample.y));

    // Planck: circle on thin rotated ramp — glancing contact then separation
    expect(maxY).toBeGreaterThan(420);
    expect(maxY).toBeLessThan(550);
  });

  it("matches collider rotation when read from a Figma relativeTransform", () => {
    const width = 320;
    const height = 24;
    const expectedCenter = { x: 200, y: 280 };
    const transform = figmaTransformForRotation(-35, width, height, expectedCenter);

    const rotationDegrees = rotationFromRelativeTransform(transform);
    const center = centerFromRelativeTransform(transform, width, height);
    const corners = cornersFromRelativeTransform(transform, width, height);

    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration: 1.5, fps: 60 },
      bodies: [
        {
          bodyId: "ramp",
          figmaNodeId: "ramp-node",
          role: "static",
          shape: "rectangle",
          centerX: center.x,
          centerY: center.y,
          width,
          height,
          rotationDegrees,
          corners,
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
      ],
    });

    const ball = result.bodies.ball!;
    const earlyMaxY = Math.max(...ball.samples.slice(0, 60).map((s) => s.y));
    const final = ball.samples[ball.samples.length - 1]!;

    expect(earlyMaxY).toBeLessThan(400);
    expect(final.x).toBeGreaterThan(200);
  });

  it("collides when Figma rotation is +35 degrees", () => {
    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration: 1.5, fps: 60 },
      bodies: rampFromFigmaRotation(35, 24),
    });

    const ball = result.bodies.ball!;
    const earlyMaxY = Math.max(...ball.samples.slice(0, 60).map((s) => s.y));
    const final = ball.samples[ball.samples.length - 1]!;

    expect(earlyMaxY).toBeLessThan(400);
    expect(final.x).toBeLessThan(200);
  });
});

function rampFromFigmaRotation(figmaRotationDegrees: number, rampHeight = 24) {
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
      role: "static" as const,
      shape: "rectangle" as const,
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
      role: "dynamic" as const,
      shape: "circle" as const,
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
