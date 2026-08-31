import { describe, expect, it } from "vitest";
import {
  createPhysicsEngine,
  DEFAULT_PHYSICS_ENGINE_KIND,
  getActivePhysicsEngineKind,
  setActivePhysicsEngineKind,
} from "../src/physics/engine/physics-engine-factory";
import type { PhysicsEngine } from "../src/physics/engine/physics-engine";
import { createVerticalDropDiagnostic } from "../src/physics/simulation/diagnostic-scenario";
import { runSimulation } from "../src/physics/simulation/simulator";

function expectEngineContract(engine: PhysicsEngine): void {
  expect(engine.kind).toBe("planck");
  expect(typeof engine.createWorld).toBe("function");
  expect(typeof engine.addBody).toBe("function");
  expect(typeof engine.setBodyTransform).toBe("function");
  expect(typeof engine.step).toBe("function");
  expect(typeof engine.getBodyStates).toBe("function");
  expect(typeof engine.destroy).toBe("function");
  expect(typeof engine.getIntegrationStepMs).toBe("function");
}

describe("physics engine factory", () => {
  it("defaults to Planck (Box2D)", () => {
    expect(DEFAULT_PHYSICS_ENGINE_KIND).toBe("planck");
    expect(getActivePhysicsEngineKind()).toBe("planck");
    expectEngineContract(createPhysicsEngine());
  });

  it("allows tests to override the active engine kind", () => {
    const previous = getActivePhysicsEngineKind();
    setActivePhysicsEngineKind("planck");
    expect(createPhysicsEngine().kind).toBe("planck");
    setActivePhysicsEngineKind(previous);
  });
});

describe("physics engine simulation contract", () => {
  it("runs a diagnostic drop through the default engine", () => {
    const engine = createPhysicsEngine();
    const result = runSimulation(createVerticalDropDiagnostic(), { engine });

    expect(result.engineKind).toBe("planck");
    expect(result.bodies.box!.samples.length).toBeGreaterThan(1);
  });
});
