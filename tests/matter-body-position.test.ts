import { describe, expect, it } from "vitest";
import {
  centerFromRelativeTransform,
  cornersFromRelativeTransform,
  rotationFromRelativeTransform,
} from "../src/main/figma/body-definition-builder";
import {
  createPlanckBodyFromDefinition,
  createPlanckPhysicsEngine,
} from "../src/physics/engine/planck-engine";
import { planckPositionToFigma } from "../src/physics/coordinates/planck-transform";
import { figmaTransformForRotation } from "./figma-transform.test";
import type { BodyDefinition } from "../src/physics/simulation/body-definition";

function rectangleDefinition(
  rotation: number,
  width: number,
  height: number,
  expectedCenter: { x: number; y: number },
): BodyDefinition {
  const transform = figmaTransformForRotation(
    rotation,
    width,
    height,
    expectedCenter,
  );

  return {
    bodyId: "ramp",
    figmaNodeId: "ramp-node",
    role: "static",
    shape: "rectangle",
    centerX: expectedCenter.x,
    centerY: expectedCenter.y,
    width,
    height,
    rotationDegrees: rotationFromRelativeTransform(transform),
    corners: cornersFromRelativeTransform(transform, width, height),
    mass: 0,
    friction: 0,
    restitution: 0,
  };
}

describe("Planck box body placement", () => {
  for (const rotation of [0, 35, -35, 90]) {
    it(`keeps geometric center at ${rotation}°`, () => {
      const width = 320;
      const height = 24;
      const expectedCenter = { x: 200, y: 280 };
      const definition = rectangleDefinition(
        rotation,
        width,
        height,
        expectedCenter,
      );

      const { body } = createPlanckBodyFromDefinition(definition);
      const position = planckPositionToFigma(body.getPosition());

      expect(position.x).toBeCloseTo(expectedCenter.x, 1);
      expect(position.y).toBeCloseTo(expectedCenter.y, 1);
      expect(
        centerFromRelativeTransform(
          figmaTransformForRotation(rotation, width, height, expectedCenter),
          width,
          height,
        ).x,
      ).toBeCloseTo(expectedCenter.x, 3);
    });
  }
});

describe("Planck rotation reporting", () => {
  it("reports initial Figma rotation from body angle", () => {
    const width = 100;
    const height = 50;
    const center = { x: 200, y: 200 };
    const definition = rectangleDefinition(35, width, height, center);

    const engine = createPlanckPhysicsEngine();
    const world = engine.createWorld({ gravityX: 0, gravityY: 0 });
    engine.addBody(world, { ...definition, role: "dynamic", mass: 1 });
    const [state] = engine.getBodyStates(world);
    expect(state!.transform.rotation).toBeCloseTo(35, 3);
    engine.destroy(world);
  });
});

describe("Planck kinematic body", () => {
  it("updates transform via setBodyTransform", () => {
    const engine = createPlanckPhysicsEngine();
    const world = engine.createWorld({ gravityX: 0, gravityY: 0 });
    engine.addBody(world, {
      bodyId: "platform",
      figmaNodeId: "platform-node",
      role: "kinematic",
      shape: "rectangle",
      centerX: 100,
      centerY: 200,
      width: 200,
      height: 20,
      rotationDegrees: 0,
      mass: 0,
      friction: 0.8,
      restitution: 0.1,
    });

    engine.setBodyTransform(world, "platform", {
      x: 150,
      y: 250,
      rotation: 15,
    });

    const [state] = engine.getBodyStates(world);
    expect(state!.transform.x).toBeCloseTo(150, 1);
    expect(state!.transform.y).toBeCloseTo(250, 1);
    expect(state!.transform.rotation).toBeCloseTo(15, 1);
    engine.destroy(world);
  });
});
