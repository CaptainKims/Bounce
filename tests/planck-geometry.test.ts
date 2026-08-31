import { describe, expect, it } from "vitest";
import {
  centerFromRelativeTransform,
  cornersFromRelativeTransform,
  rotationFromRelativeTransform,
} from "../src/main/figma/body-definition-builder";
import { figmaCornersFromPlanckBoxBody } from "../src/physics/coordinates/planck-transform";
import { cornersMatchWithinTolerance } from "../src/physics/coordinates/collider-geometry";
import { createPlanckBodyFromDefinition } from "../src/physics/engine/planck-engine";
import type { BodyDefinition } from "../src/physics/simulation/body-definition";
import { figmaTransformForRotation } from "./figma-transform.test";

/** Box+angle bodies omit corners so createPlanckBodyFromDefinition uses the Box fixture path. */
function staticBoxDefinition(
  rotation: number,
  width: number,
  height: number,
  center: { x: number; y: number },
): BodyDefinition {
  const transform = figmaTransformForRotation(rotation, width, height, center);
  return {
    bodyId: "rect",
    figmaNodeId: "node",
    role: "static",
    shape: "rectangle",
    centerX: center.x,
    centerY: center.y,
    width,
    height,
    rotationDegrees: rotationFromRelativeTransform(transform),
    mass: 0,
    friction: 0,
    restitution: 0,
  };
}

describe("Planck box collider matches Figma geometry", () => {
  const cases = [
    { rotation: 0, width: 120, height: 80 },
    { rotation: 35, width: 320, height: 24 },
    { rotation: -35, width: 320, height: 24 },
    { rotation: 90, width: 100, height: 50 },
    { rotation: 180, width: 80, height: 40 },
    { rotation: 270, width: 200, height: 100 },
  ];

  for (const testCase of cases) {
    it(`matches Figma corners at ${testCase.rotation}°`, () => {
      const center = { x: 200, y: 280 };
      const transform = figmaTransformForRotation(
        testCase.rotation,
        testCase.width,
        testCase.height,
        center,
      );
      const figmaCorners = cornersFromRelativeTransform(
        transform,
        testCase.width,
        testCase.height,
      );

      const definition = staticBoxDefinition(
        testCase.rotation,
        testCase.width,
        testCase.height,
        center,
      );

      const { body } = createPlanckBodyFromDefinition(definition);
      const planckCorners = figmaCornersFromPlanckBoxBody(
        (local) => body.getWorldPoint(local),
        testCase.width / 2,
        testCase.height / 2,
      );

      expect(
        cornersMatchWithinTolerance(figmaCorners, planckCorners, 1),
      ).toBe(true);
      expect(
        centerFromRelativeTransform(transform, testCase.width, testCase.height).x,
      ).toBeCloseTo(center.x, 3);
    });
  }
});
