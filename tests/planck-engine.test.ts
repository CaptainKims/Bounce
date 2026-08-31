import { describe, expect, it } from "vitest";
import { createPhysicsEngine } from "../src/physics/engine/physics-engine-factory";
import { runSimulation } from "../src/physics/simulation/simulator";
import { createVerticalDropDiagnostic } from "../src/physics/simulation/diagnostic-scenario";
import {
  centerFromRelativeTransform,
  cornersFromRelativeTransform,
  rotationFromRelativeTransform,
} from "../src/main/figma/body-definition-builder";
import { figmaTransformForRotation } from "./figma-transform.test";

describe("Planck engine integration", () => {
  it("passes vertical drop diagnostic", () => {
    const result = runSimulation(createVerticalDropDiagnostic(), {
      engine: createPhysicsEngine("planck"),
    });
    const box = result.bodies.box!;
    expect(box.samples.at(-1)!.y).toBeGreaterThan(box.initialTransform.y);
    expect(Math.max(...box.samples.map((s) => Math.abs(s.rotation)))).toBeLessThan(
      0.01,
    );
  });

  it("rests on a horizontal static surface", () => {
    const result = runSimulation(
      {
        world: { gravityX: 0, gravityY: 1, duration: 1, fps: 60 },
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
            corners: [],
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
            restitution: 0.4,
          },
        ],
      },
      { engine: createPhysicsEngine("planck") },
    );
    expect(result.bodies.ball!.samples.at(-1)!.y).toBeLessThan(400);
  });
});

describe("Planck known limitations", () => {
  it("circle on thin rotated static ramp loses sustained contact", () => {
    const width = 320;
    const height = 24;
    const center = { x: 200, y: 280 };
    const transform = figmaTransformForRotation(-35, width, height, center);

    const scene = {
      world: { gravityX: 0, gravityY: 1, duration: 1.5, fps: 60 },
      bodies: [
        {
          bodyId: "ramp",
          figmaNodeId: "ramp",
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
          figmaNodeId: "ball",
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
      ],
    };

    const planck = runSimulation(scene, { engine: createPhysicsEngine("planck") });
    const planckMaxY = Math.max(...planck.bodies.ball!.samples.map((s) => s.y));

    expect(planckMaxY).toBeGreaterThan(420);
  });
});
