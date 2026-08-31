import { describe, expect, it } from "vitest";
import { buildBodyMotionTracks } from "../src/bake/keyframe-builder";
import {
  cornersFromRelativeTransform,
  rotationFromRelativeTransform,
} from "../src/main/figma/body-definition-builder";
import {
  cornersFromRectangleSpec,
  cornersMatchWithinTolerance,
  isClockwiseTurnFromVector,
  rotateVectorClockwiseDegrees,
} from "../src/physics/coordinates/collider-geometry";
import {
  degreesToRadians,
  engineAngleToFigmaRotationDegrees,
  figmaRotationToEngineAngle,
  figmaRotationToMatterAngle,
  matterAngleToContinuousFigmaDegrees,
  matterBodyToTransform,
  transformOriginFromCenter,
} from "../src/physics/coordinates/coordinate-converter";
import { createPlanckBodyFromDefinition } from "../src/physics/engine/planck-engine";
import { figmaCornersFromPlanckBoxBody } from "../src/physics/coordinates/planck-transform";
import { runSimulation } from "../src/physics/simulation/simulator";
import type { BodyDefinition } from "../src/physics/simulation/body-definition";
import { figmaCornersFromCenter, figmaOriginFromCenter } from "../src/physics/coordinates/figma-transform";

import { figmaTransformForRotation } from "./figma-transform.test";

describe("rotation convention documentation", () => {
  it("uses identity sign for Figma CW degrees ↔ Planck radians (Y flip handles axis)", () => {
    expect(figmaRotationToEngineAngle(35)).toBeCloseTo(degreesToRadians(35));
    expect(engineAngleToFigmaRotationDegrees(degreesToRadians(35))).toBeCloseTo(
      35,
    );
    expect(figmaRotationToEngineAngle(-20)).toBeCloseTo(degreesToRadians(-20));
  });

  it("keeps identity sign for legacy Matter CW radians", () => {
    expect(figmaRotationToMatterAngle(35)).toBeCloseTo(degreesToRadians(35));
    expect(matterAngleToContinuousFigmaDegrees(degreesToRadians(35))).toBeCloseTo(
      35,
    );
  });

  it("extracts the same sign from relativeTransform as the matrix angle", () => {
    for (const rotation of [-35, 0, 35]) {
      const transform = figmaTransformForRotation(rotation, 100, 50, {
        x: 200,
        y: 150,
      });
      expect(rotationFromRelativeTransform(transform)).toBeCloseTo(rotation, 5);
    }
  });
});

describe("clockwise vs counter-clockwise direction", () => {
  it("rotates a +X vector toward +Y for positive degrees (CW in Y-down)", () => {
    const start = { x: 1, y: 0 };
    const turned = rotateVectorClockwiseDegrees(start, 10);
    expect(isClockwiseTurnFromVector(start, turned)).toBe(true);
    expect(turned.y).toBeGreaterThan(0);
  });

  it("rotates a +X vector upward for negative degrees (CCW in Y-down)", () => {
    const start = { x: 1, y: 0 };
    const turned = rotateVectorClockwiseDegrees(start, -10);
    expect(isClockwiseTurnFromVector(start, turned)).toBe(false);
    expect(turned.y).toBeLessThan(0);
  });

  it("keeps +10° → +20° → +30° continuous through engine round-trip", () => {
    const sequence = [10, 20, 30];
    const roundTrip = sequence.map((deg) =>
      engineAngleToFigmaRotationDegrees(figmaRotationToEngineAngle(deg)),
    );
    for (let i = 0; i < sequence.length; i += 1) {
      expect(roundTrip[i]).toBeCloseTo(sequence[i], 5);
    }
  });
});

describe("collider geometry invariant", () => {
  const cases = [
    { name: "unrotated", rotation: 0, width: 120, height: 80, center: { x: 200, y: 150 } },
    { name: "+35°", rotation: 35, width: 320, height: 24, center: { x: 200, y: 280 } },
    { name: "-35°", rotation: -35, width: 320, height: 24, center: { x: 200, y: 280 } },
    { name: "non-square", rotation: 20, width: 100, height: 50, center: { x: 120, y: 90 } },
    { name: "translated", rotation: 15, width: 80, height: 40, center: { x: 400, y: 300 } },
    { name: "thin", rotation: -35, width: 320, height: 12, center: { x: 200, y: 280 } },
  ] as const;

  for (const testCase of cases) {
    it(`matches Figma corners for ${testCase.name}`, () => {
      const transform = figmaTransformForRotation(
        testCase.rotation,
        testCase.width,
        testCase.height,
        testCase.center,
      );
      const figmaCorners = cornersFromRelativeTransform(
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
        centerX: testCase.center.x,
        centerY: testCase.center.y,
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
      const specCorners = cornersFromRectangleSpec({
        centerX: testCase.center.x,
        centerY: testCase.center.y,
        width: testCase.width,
        height: testCase.height,
        rotationDegrees,
      });

      expect(cornersMatchWithinTolerance(figmaCorners, specCorners, 0.01)).toBe(
        true,
      );
      expect(
        cornersMatchWithinTolerance(figmaCorners, planckCorners, 1),
      ).toBe(true);
      expect(rotationDegrees).toBeCloseTo(testCase.rotation, 5);
    });
  }
});

describe("rotating rectangle regression", () => {
  const angularVelocityRadPerMs = degreesToRadians(90) / 1000;

  function spinBody(initialAngularVelocity: number): BodyDefinition {
    return {
      bodyId: "rect",
      figmaNodeId: "rect-node",
      role: "dynamic",
      shape: "rectangle",
      centerX: 200,
      centerY: 200,
      width: 100,
      height: 50,
      rotationDegrees: 0,
      corners: figmaCornersFromCenter({ x: 200, y: 200 }, 100, 50, 0),
      mass: 1,
      friction: 0,
      restitution: 0,
      initialAngularVelocity: initialAngularVelocity,
    };
  }

  it("rotates clockwise with positive angular velocity", () => {
    const result = runSimulation({
      world: { gravityX: 0, gravityY: 0, duration: 0.5, fps: 60 },
      bodies: [spinBody(angularVelocityRadPerMs)],
    });
    const body = result.bodies.rect!;
    const rotations = body.samples.map((sample) => sample.rotation);

    expect(rotations[0]).toBeCloseTo(0, 3);
    expect(rotations[10]).toBeGreaterThan(0);
    expect(rotations[rotations.length - 1]).toBeGreaterThan(rotations[10]!);

    const tracks = buildBodyMotionTracks(body);
    expect(tracks.rotation[0].value).toBeCloseTo(0);
    expect(tracks.rotation[tracks.rotation.length - 1].value).toBeGreaterThan(0);
  });

  it("rotates counter-clockwise with negative angular velocity", () => {
    const result = runSimulation({
      world: { gravityX: 0, gravityY: 0, duration: 0.5, fps: 60 },
      bodies: [spinBody(-angularVelocityRadPerMs)],
    });
    const body = result.bodies.rect!;
    const rotations = body.samples.map((sample) => sample.rotation);

    expect(rotations[10]).toBeLessThan(0);
    expect(rotations[rotations.length - 1]).toBeLessThan(rotations[10]!);
  });
});

describe("transform origin with corrected rotation", () => {
  it("does not drift translation when rotating around center", () => {
    const width = 100;
    const height = 50;
    const center = { x: 200, y: 200 };
    const initialOrigin = transformOriginFromCenter(center, width, height, 0);
    const rotatedOrigin = transformOriginFromCenter(center, width, height, 45);

    expect(rotatedOrigin.x - initialOrigin.x).not.toBeCloseTo(0, 0);
    expect(rotatedOrigin).toEqual(
      figmaOriginFromCenter(center, width, height, 45),
    );
  });
});

describe("ramp collision direction", () => {
  function rampScene(figmaRotation: number): BodyDefinition[] {
    const width = 320;
    const height = 24;
    const center = { x: 200, y: 280 };
    const transform = figmaTransformForRotation(figmaRotation, width, height, center);
    return [
      {
        bodyId: "ramp",
        figmaNodeId: "ramp-node",
        role: "static",
        shape: "rectangle",
        centerX: center.x,
        centerY: center.y,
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

  it("rolls right on a -35° ramp (Figma CW: high side on the left)", () => {
    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration: 1.5, fps: 60 },
      bodies: rampScene(-35),
    });
    const ball = result.bodies.ball!;
    const maxY = Math.max(...ball.samples.map((s) => s.y));
    const final = ball.samples[ball.samples.length - 1]!;
    expect(maxY).toBeGreaterThan(420);
    expect(final.x).toBeGreaterThan(200);
  });

  it("rolls left on a +35° ramp (Figma CW: high side on the right)", () => {
    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration: 1.5, fps: 60 },
      bodies: rampScene(35),
    });
    const ball = result.bodies.ball!;
    const maxY = Math.max(...ball.samples.map((s) => s.y));
    const final = ball.samples[ball.samples.length - 1]!;
    expect(maxY).toBeGreaterThan(420);
    expect(final.x).toBeLessThan(200);
  });
});
