import { describe, expect, it } from "vitest";
import { runSimulation } from "../src/physics/simulation/simulator";
import { centerFixturesAtOrigin } from "../src/physics/geometry/polygon-geometry";
import { lShapeFixturesUncentered } from "./fixtures/l-shape-fixtures";

function centeredLShapeBody(overrides?: Partial<{
  centerX: number;
  centerY: number;
  mass: number;
  rotationDegrees: number;
  role: "static" | "dynamic" | "kinematic";
}>) {
  const fixtures = centerFixturesAtOrigin(lShapeFixturesUncentered());
  return {
    bodyId: "l-shape",
    figmaNodeId: "l-shape-node",
    role: overrides?.role ?? "dynamic",
    shape: "polygon" as const,
    centerX: overrides?.centerX ?? 200,
    centerY: overrides?.centerY ?? 120,
    width: 40,
    height: 40,
    rotationDegrees: overrides?.rotationDegrees ?? 0,
    fixtures,
    mass: overrides?.mass ?? 7,
    friction: 0.5,
    restitution: 0.2,
  };
}

function polygonFloor(centerY: number) {
  return {
    bodyId: "floor",
    figmaNodeId: "floor-node",
    role: "static" as const,
    shape: "polygon" as const,
    centerX: 200,
    centerY,
    width: 400,
    height: 20,
    rotationDegrees: 0,
    fixtures: [
      {
        localVertices: [
          { x: -200, y: -10 },
          { x: 200, y: -10 },
          { x: 200, y: 10 },
          { x: -200, y: 10 },
        ],
      },
    ],
    mass: 0,
    friction: 0.9,
    restitution: 0.05,
  };
}

describe("polygon simulation integration", () => {
  it("dynamic circle lands on a static polygon floor", () => {
    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration: 1.2, fps: 60 },
      bodies: [
        polygonFloor(360),
        {
          bodyId: "ball",
          figmaNodeId: "ball-node",
          role: "dynamic",
          shape: "circle",
          centerX: 200,
          centerY: 80,
          width: 32,
          height: 32,
          rotationDegrees: 0,
          mass: 2,
          friction: 0.4,
          restitution: 0.2,
        },
      ],
    });

    const ball = result.bodies["ball"]!;
    const startY = ball.samples[0]!.y;
    const endY = ball.samples[ball.samples.length - 1]!.y;

    expect(endY).toBeGreaterThan(startY);
    expect(endY).toBeLessThan(340);
  });

  it("dynamic L-shape rests on a polygon floor", () => {
    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration: 1.2, fps: 60 },
      bodies: [polygonFloor(360), centeredLShapeBody({ centerY: 80 })],
    });

    const lBody = result.bodies["l-shape"]!;
    expect(lBody.samples[lBody.samples.length - 1]!.y).toBeGreaterThan(lBody.samples[0]!.y);
    expect(lBody.samples[lBody.samples.length - 1]!.y).toBeLessThan(340);
  });

  it("kinematic polygon platform moves under a falling dynamic circle", () => {
    const duration = 2;
    const fps = 60;
    const stepCount = Math.round(duration * fps);

    const platformPath = Array.from({ length: stepCount + 1 }, (_, step) => ({
      time: step / fps,
      centerX: 200 + (step / stepCount) * 80,
      centerY: 220,
      rotationDegrees: 0,
    }));

    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration, fps },
      bodies: [
        {
          bodyId: "platform",
          figmaNodeId: "platform-node",
          role: "kinematic",
          shape: "polygon",
          centerX: 200,
          centerY: 220,
          width: 240,
          height: 24,
          rotationDegrees: 0,
          fixtures: [
            {
              localVertices: [
                { x: -120, y: -12 },
                { x: 120, y: -12 },
                { x: 120, y: 12 },
                { x: -120, y: 12 },
              ],
            },
          ],
          mass: 0,
          friction: 1,
          restitution: 0,
          kinematicPath: platformPath,
        },
        {
          bodyId: "ball",
          figmaNodeId: "ball-node",
          role: "dynamic",
          shape: "circle",
          centerX: 200,
          centerY: 80,
          width: 40,
          height: 40,
          rotationDegrees: 0,
          mass: 1,
          friction: 1,
          restitution: 0,
        },
      ],
    });

    const ball = result.bodies["ball"]!;
    const platform = result.bodies["platform"]!;
    const maxY = Math.max(...ball.samples.map((sample) => sample.y));
    const platformMoved =
      platform.samples[platform.samples.length - 1]!.x -
      platform.samples[0]!.x;

    expect(platformMoved).toBeGreaterThan(50);
    expect(maxY).toBeGreaterThan(180);
    expect(maxY).toBeLessThan(240);
  });
});
