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

describe("static ramp geometry parity", () => {
  it("matches Figma corners with Planck Box body", () => {
    const { transform, width, height } = buildRampTransform(-35);
    const corners = cornersFromRelativeTransform(transform, width, height);
    const center = centerFromRelativeTransform(transform, width, height);
    const rotationDegrees = rotationFromRelativeTransform(transform);

    const definition: BodyDefinition = {
      bodyId: "ramp",
      figmaNodeId: "ramp-node",
      role: "static",
      shape: "rectangle",
      centerX: center.x,
      centerY: center.y,
      width,
      height,
      rotationDegrees,
      mass: 0,
      friction: 0,
      restitution: 0,
    };

    const { body } = createPlanckBodyFromDefinition(definition);
    const planckCorners = figmaCornersFromPlanckBoxBody(
      (local) => body.getWorldPoint(local),
      width / 2,
      height / 2,
    );

    expect(cornersMatchWithinTolerance(corners, planckCorners, 1)).toBe(true);
  });
});

function buildRampTransform(figmaRotationDegrees: number) {
  const width = 320;
  const height = 24;
  const expectedCenter = { x: 200, y: 280 };
  const transform = figmaTransformForRotation(
    figmaRotationDegrees,
    width,
    height,
    expectedCenter,
  );
  return { transform, width, height };
}
