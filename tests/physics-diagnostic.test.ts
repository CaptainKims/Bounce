import { describe, expect, it } from "vitest";
import { hasRotationDiscontinuity } from "../src/bake/simulation-diagnostic";
import { degreesToRadians } from "../src/physics/coordinates/coordinate-converter";
import {
  createFrictionSlideDiagnostic,
  createRestitutionBounceDiagnostic,
  createRotatedRampBoxDropDiagnostic,
  createRotatedRampCircleDropDiagnostic,
  createSpinningBoxDiagnostic,
  createVerticalDropDiagnostic,
  firstBounceApexY,
} from "../src/physics/simulation/diagnostic-scenario";
import { runSimulation } from "../src/physics/simulation/simulator";

describe("Newton RBD diagnostics — Planck (default)", () => {
  it("TEST 1: vertical box drop stays aligned and lands on floor", () => {
    const result = runSimulation(createVerticalDropDiagnostic());
    const box = result.bodies.box!;

    for (const sample of box.samples) {
      expect(sample.x).toBeCloseTo(box.initialTransform.x, 0);
      expect(Math.abs(sample.rotation)).toBeLessThan(0.01);
    }

    expect(box.samples.at(-1)!.y).toBeGreaterThan(box.initialTransform.y);
    expect(box.samples.at(-1)!.y).toBeLessThan(280);
    expect(hasRotationDiscontinuity(box.samples)).toBe(false);
  });

  it("TEST 2: box collides with rotated ramp without extreme tunneling", () => {
    const result = runSimulation(createRotatedRampBoxDropDiagnostic());
    const box = result.bodies.box!;
    const maxY = Math.max(...box.samples.map((sample) => sample.y));

    expect(maxY).toBeLessThan(520);
    expect(maxY).toBeGreaterThan(120);
  });

  it("TEST 3: continuous clockwise spin with initial angular velocity", () => {
    const cw = degreesToRadians(90) / 1000;
    const result = runSimulation(createSpinningBoxDiagnostic(cw));
    const box = result.bodies.box!;
    const finalRotation = box.samples.at(-1)!.rotation;

    expect(finalRotation).toBeGreaterThan(150);
    expect(hasRotationDiscontinuity(box.samples)).toBe(false);
  });

  it("TEST 3: continuous counter-clockwise spin", () => {
    const ccw = degreesToRadians(-90) / 1000;
    const result = runSimulation(createSpinningBoxDiagnostic(ccw));
    const box = result.bodies.box!;
    const finalRotation = box.samples.at(-1)!.rotation;

    expect(finalRotation).toBeLessThan(-150);
    expect(hasRotationDiscontinuity(box.samples)).toBe(false);
  });

  it("TEST 4: higher restitution produces a higher first bounce", () => {
    const low = runSimulation(createRestitutionBounceDiagnostic(0.1));
    const high = runSimulation(createRestitutionBounceDiagnostic(0.8));
    const floorRestY = 320 - 10 - 30;

    const lowApex = firstBounceApexY(low.bodies.ball!.samples, floorRestY);
    const highApex = firstBounceApexY(high.bodies.ball!.samples, floorRestY);

    expect(lowApex).not.toBeNull();
    expect(highApex).not.toBeNull();
    expect(highApex!).toBeLessThan(lowApex!);
  });

  it("TEST 5: higher friction reduces slide under diagonal gravity", () => {
    const lowFriction = runSimulation(createFrictionSlideDiagnostic(0));
    const highFriction = runSimulation(createFrictionSlideDiagnostic(0.95));

    const drift = (samples: { x: number }[]) =>
      Math.abs(samples.at(-1)!.x - samples[0]!.x);

    expect(drift(highFriction.bodies.box!.samples)).toBeLessThan(
      drift(lowFriction.bodies.box!.samples) * 0.85,
    );
  });
});

describe("Planck thin rotated ramp (known Box2D limitation)", () => {
  it("documents circle-vs-thin-ramp contact separation (radius > ramp thickness)", () => {
    const result = runSimulation(createRotatedRampCircleDropDiagnostic());
    const maxY = Math.max(
      ...result.bodies.ball!.samples.map((sample) => sample.y),
    );

    expect(maxY).toBeGreaterThan(420);
  });
});
