import { describe, expect, it } from "vitest";
import {
  computeAdaptiveSubstepMs,
  MAX_SUBSTEPS_PER_FRAME,
  stepFrameWithAdaptiveSubsteps,
} from "../src/physics/simulation/adaptive-substep";
import { getMaxStepMs } from "../src/physics/engine/collision-config";

describe("adaptive substep (Phase 5 fixed timestep)", () => {
  it("caps substep size by MIN_PHYSICS_HZ at low speed", () => {
    const hints = {
      minStaticThickness: 24,
      minDynamicRadius: 40,
    };
    const stepMs = computeAdaptiveSubstepMs(0, 1, hints, [
      {
        bodyId: "ball",
        transform: { x: 0, y: 0, rotation: 0 },
        velocityX: 0,
        velocityY: 0,
        angularVelocity: 0,
        angleRadians: 0,
      },
    ]);

    expect(stepMs).toBeCloseTo(getMaxStepMs(0, 1), 5);
  });

  it("shrinks substeps when dynamic bodies move quickly", () => {
    const hints = {
      minStaticThickness: 24,
      minDynamicRadius: 40,
    };
    const slow = computeAdaptiveSubstepMs(0, 1, hints, [
      {
        bodyId: "ball",
        transform: { x: 0, y: 0, rotation: 0 },
        velocityX: 0,
        velocityY: 0.1,
        angularVelocity: 0,
        angleRadians: 0,
      },
    ]);
    const fast = computeAdaptiveSubstepMs(0, 3, hints, [
      {
        bodyId: "ball",
        transform: { x: 0, y: 0, rotation: 0 },
        velocityX: 0,
        velocityY: 2,
        angularVelocity: 0,
        angleRadians: 0,
      },
    ]);

    expect(fast).toBeLessThan(slow);
  });

  it("falls back to base step when reported speed is non-finite", () => {
    const hints = {
      minStaticThickness: 24,
      minDynamicRadius: 40,
    };
    const stepMs = computeAdaptiveSubstepMs(0, 1, hints, [
      {
        bodyId: "ball",
        transform: { x: 0, y: 0, rotation: 0 },
        velocityX: Number.POSITIVE_INFINITY,
        velocityY: 0,
        angularVelocity: 0,
        angleRadians: 0,
      },
    ]);

    expect(stepMs).toBeCloseTo(getMaxStepMs(0, 1), 5);
  });

  it("caps substeps per frame to avoid unbounded loops", () => {
    let substepCount = 0;
    stepFrameWithAdaptiveSubsteps(
      () => {
        substepCount += 1;
      },
      () => [
        {
          bodyId: "ball",
          transform: { x: 0, y: 0, rotation: 0 },
          velocityX: 0,
          velocityY: 100,
          angularVelocity: 0,
          angleRadians: 0,
        },
      ],
      1000 / 60,
      0,
      1,
      { minStaticThickness: 1, minDynamicRadius: 1 },
    );

    expect(substepCount).toBeLessThanOrEqual(MAX_SUBSTEPS_PER_FRAME);
    expect(substepCount).toBeGreaterThan(0);
  });
});
