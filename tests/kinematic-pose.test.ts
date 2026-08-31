import { describe, expect, it } from "vitest";
import { sampleKinematicPath } from "../src/physics/simulation/kinematic-pose";
import type { KinematicPoseSample } from "../src/physics/simulation/simulation-scene";

describe("sampleKinematicPath", () => {
  const path: KinematicPoseSample[] = [
    { time: 0, centerX: 100, centerY: 200, rotationDegrees: 0 },
    { time: 1, centerX: 300, centerY: 400, rotationDegrees: 90 },
  ];

  it("interpolates center and rotation between samples", () => {
    const mid = sampleKinematicPath(path, 0.5);

    expect(mid.centerX).toBeCloseTo(200);
    expect(mid.centerY).toBeCloseTo(300);
    expect(mid.rotationDegrees).toBeCloseTo(45);
  });
});
