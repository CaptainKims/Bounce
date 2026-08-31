import { describe, expect, it } from "vitest";
import {
  figmaAngularVelocityToPlanck,
  figmaGravityToPlanck,
  figmaLocalOffsetToPlanck,
  figmaPositionToPlanck,
  figmaRotationDegreesToPlanckRadians,
  planckAngularVelocityToFigma,
  planckLinearVelocityToFigma,
  planckPositionToFigma,
  planckRadiansToFigmaRotationDegrees,
} from "../src/physics/coordinates/planck-transform";
import { GRAVITY_UNITS_TO_PX_PER_SEC2 } from "../src/physics/coordinates/gravity-config";

describe("Planck coordinate boundary", () => {
  it("round-trips position through Y flip", () => {
    const figma = { x: 120, y: 280 };
    expect(planckPositionToFigma(figmaPositionToPlanck(figma))).toEqual(figma);
  });

  it("round-trips rotation through sign conversion", () => {
    for (const degrees of [-35, 0, 35, 90, 180, 270, 370]) {
      const roundTrip = planckRadiansToFigmaRotationDegrees(
        figmaRotationDegreesToPlanckRadians(degrees),
      );
      expect(roundTrip).toBeCloseTo(degrees, 5);
    }
  });

  it("maps Figma down-gravity to Planck negative Y acceleration", () => {
    const planck = figmaGravityToPlanck(0, 1);
    expect(planck.x).toBe(0);
    expect(planck.y).toBeCloseTo(-GRAVITY_UNITS_TO_PX_PER_SEC2);
  });

  it("maps local offsets from Figma Y-down to Planck Y-up body space", () => {
    expect(figmaLocalOffsetToPlanck({ x: -20, y: -10 })).toEqual({
      x: -20,
      y: 10,
    });
  });

  it("round-trips linear and angular velocity units", () => {
    const linear = planckLinearVelocityToFigma(300, -500);
    expect(linear.x).toBeCloseTo(0.3);
    expect(linear.y).toBeCloseTo(0.5);

    const angular = planckAngularVelocityToFigma(
      figmaAngularVelocityToPlanck(0.001),
    );
    expect(angular).toBeCloseTo(0.001);
  });
});

describe("rotation continuity through Planck boundary", () => {
  it("preserves continuous degrees across ±180°", () => {
    const angles = [170, 175, 179, 181, 185, 190];
    const rotations = angles.map((deg) =>
      planckRadiansToFigmaRotationDegrees(
        figmaRotationDegreesToPlanckRadians(deg),
      ),
    );
    for (let i = 0; i < angles.length; i += 1) {
      expect(rotations[i]).toBeCloseTo(angles[i]!, 5);
    }
  });
});
