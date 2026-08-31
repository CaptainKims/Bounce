import { describe, expect, it } from "vitest";
import {
  centerToTopLeft,
  degreesToRadians,
  figmaRotationToMatterAngle,
  matterAngleToContinuousFigmaDegrees,
  matterAngleToFigmaRotation,
  matterBodyToTransform,
  normalizeAngleDegrees,
  radiansToDegrees,
  topLeftToCenter,
  transformOriginFromCenter,
} from "../src/physics/coordinates/coordinate-converter";
import {
  figmaGravityToEngine,
  MATTER_GRAVITY_SCALE,
} from "../src/physics/coordinates/gravity-config";

describe("coordinate conversion", () => {
  it("converts top-left to center and back", () => {
    const center = topLeftToCenter({ x: 100, y: 50 }, 40, 20);
    expect(center).toEqual({ x: 120, y: 60 });

    const topLeft = centerToTopLeft(center, 40, 20);
    expect(topLeft).toEqual({ x: 100, y: 50 });
  });

  it("converts degrees and radians", () => {
    expect(radiansToDegrees(Math.PI / 2)).toBeCloseTo(90);
    expect(degreesToRadians(180)).toBeCloseTo(Math.PI);
  });

  it("passes figma gravity to the engine 1:1", () => {
    expect(figmaGravityToEngine({ x: 0, y: 1 })).toEqual({ x: 0, y: 1 });
    expect(figmaGravityToEngine({ x: 0, y: 10 })).toEqual({ x: 0, y: 10 });
    expect(MATTER_GRAVITY_SCALE).toBe(0.001);
  });

  it("uses continuous degrees in matterBodyToTransform", () => {
    const transform = matterBodyToTransform(
      120,
      60,
      figmaRotationToMatterAngle(45),
    );
    expect(transform.x).toBe(120);
    expect(transform.y).toBe(60);
    expect(transform.rotation).toBeCloseTo(45);

    const wrapped = matterBodyToTransform(
      0,
      0,
      figmaRotationToMatterAngle(190),
    );
    expect(wrapped.rotation).toBeCloseTo(190);
    expect(matterAngleToContinuousFigmaDegrees(figmaRotationToMatterAngle(190))).toBeCloseTo(
      190,
    );
  });

  it("round-trips figma and matter rotation conventions", () => {
    const figmaRotation = 35;
    const matterAngle = figmaRotationToMatterAngle(figmaRotation);
    expect(matterAngleToFigmaRotation(matterAngle)).toBeCloseTo(figmaRotation);
  });

  it("derives transform origin from center and rotation", () => {
    const origin = transformOriginFromCenter(
      { x: 200, y: 100 },
      80,
      80,
      0,
    );
    expect(origin).toEqual({ x: 160, y: 60 });
  });

  it("normalizes angle degrees", () => {
    expect(normalizeAngleDegrees(370)).toBeCloseTo(10);
    expect(normalizeAngleDegrees(-190)).toBeCloseTo(170);
  });
});
