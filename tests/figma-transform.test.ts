import { describe, expect, it } from "vitest";
import {
  centerFromRelativeTransform,
  cornersFromRelativeTransform,
  rotationFromRelativeTransform,
} from "../src/main/figma/body-definition-builder";
import {
  cornersFromRectangleSpec,
  cornersMatchWithinTolerance,
} from "../src/physics/coordinates/collider-geometry";
import {
  figmaCornersFromCenter,
  figmaOriginFromCenter,
  figmaRotationFromTransform,
} from "../src/physics/coordinates/figma-transform";
import { figmaCornersFromPlanckBoxBody } from "../src/physics/coordinates/planck-transform";
import { createPlanckBodyFromDefinition } from "../src/physics/engine/planck-engine";
import type { BodyDefinition } from "../src/physics/simulation/body-definition";

/** Builds a relativeTransform using Figma's official rotation matrix. */
export function figmaTransformForRotation(
  rotationDegrees: number,
  width: number,
  height: number,
  center: { x: number; y: number },
): Transform {
  const radians = (rotationDegrees * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const hw = width / 2;
  const hh = height / 2;
  const tx = center.x - (cos * hw + sin * hh);
  const ty = center.y - (-sin * hw + cos * hh);
  return [
    [cos, sin, tx],
    [-sin, cos, ty],
  ];
}

describe("Figma official transform matrix", () => {
  it("matches node.rotation via atan2(-m10, m00)", () => {
    for (const rotation of [-35, 0, 35, 90]) {
      const transform = figmaTransformForRotation(rotation, 100, 50, {
        x: 200,
        y: 150,
      });
      expect(figmaRotationFromTransform(transform)).toBeCloseTo(rotation, 5);
      expect(rotationFromRelativeTransform(transform)).toBeCloseTo(rotation, 5);
    }
  });

  it("corners from center+rotation match corners from relativeTransform", () => {
    const transform = figmaTransformForRotation(35, 320, 24, {
      x: 200,
      y: 280,
    });
    const fromMatrix = cornersFromRelativeTransform(transform, 320, 24);
    const center = centerFromRelativeTransform(transform, 320, 24);
    const fromCenter = figmaCornersFromCenter(center, 320, 24, 35);
    expect(cornersMatchWithinTolerance(fromMatrix, fromCenter, 0.01)).toBe(
      true,
    );
  });
});

describe("Planck box collider matches Figma geometry", () => {
  const cases = [
    { rotation: 0, width: 120, height: 80 },
    { rotation: 35, width: 320, height: 24 },
    { rotation: -35, width: 320, height: 24 },
  ];

  for (const testCase of cases) {
    it(`Box+angle matches Figma at ${testCase.rotation}°`, () => {
      const center = { x: 200, y: 280 };
      const transform = figmaTransformForRotation(
        testCase.rotation,
        testCase.width,
        testCase.height,
        center,
      );
      const corners = cornersFromRelativeTransform(
        transform,
        testCase.width,
        testCase.height,
      );
      const rotationDegrees = rotationFromRelativeTransform(transform);

      const definition: BodyDefinition = {
        bodyId: "rect",
        figmaNodeId: "node",
        role: "static",
        shape: "rectangle",
        centerX: center.x,
        centerY: center.y,
        width: testCase.width,
        height: testCase.height,
        rotationDegrees,
        mass: 0,
        friction: 0,
        restitution: 0,
      };

      const { body } = createPlanckBodyFromDefinition(definition);
      const planckCorners = figmaCornersFromPlanckBoxBody(
        (local) => body.getWorldPoint(local),
        testCase.width / 2,
        testCase.height / 2,
      );

      expect(cornersMatchWithinTolerance(corners, planckCorners, 1)).toBe(true);
    });
  }
});

describe("figmaOriginFromCenter", () => {
  it("round-trips with center for rotated rectangles", () => {
    const center = { x: 200, y: 150 };
    figmaOriginFromCenter(center, 100, 50, 35);
    const roundTrip = centerFromRelativeTransform(
      figmaTransformForRotation(35, 100, 50, center),
      100,
      50,
    );
    expect(roundTrip.x).toBeCloseTo(center.x, 3);
    expect(roundTrip.y).toBeCloseTo(center.y, 3);
  });
});

describe("decomposed rectangle spec corners", () => {
  it("matches matrix corners when using figmaCornersFromCenter", () => {
    const transform = figmaTransformForRotation(-35, 320, 24, {
      x: 200,
      y: 280,
    });
    const matrixCorners = cornersFromRelativeTransform(transform, 320, 24);
    const specCorners = cornersFromRectangleSpec({
      centerX: 200,
      centerY: 280,
      width: 320,
      height: 24,
      rotationDegrees: -35,
    });
    expect(cornersMatchWithinTolerance(matrixCorners, specCorners, 0.01)).toBe(
      true,
    );
  });
});
