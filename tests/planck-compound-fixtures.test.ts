import { describe, expect, it } from "vitest";
import { createPhysicsEngine } from "../src/physics/engine/physics-engine-factory";
import { createPlanckBodyFromDefinition } from "../src/physics/engine/planck-engine";
import { runSimulation } from "../src/physics/simulation/simulator";
import {
  centerFixturesAtOrigin,
  totalFixtureArea,
} from "../src/physics/geometry/polygon-geometry";
import { lShapeFixturesUncentered } from "./fixtures/l-shape-fixtures";

function centeredLShapeBody(overrides?: Partial<{
  centerX: number;
  centerY: number;
  mass: number;
  rotationDegrees: number;
  role: "static" | "dynamic" | "kinematic";
}>) {
  const fixtures = centerFixturesAtOrigin(lShapeFixturesUncentered());
  return {
    bodyId: "l-shape",
    figmaNodeId: "l-shape-node",
    role: overrides?.role ?? "dynamic",
    shape: "polygon" as const,
    centerX: overrides?.centerX ?? 200,
    centerY: overrides?.centerY ?? 120,
    width: 40,
    height: 40,
    rotationDegrees: overrides?.rotationDegrees ?? 0,
    fixtures,
    mass: overrides?.mass ?? 7,
    friction: 0.5,
    restitution: 0.2,
  };
}

function countFixtures(body: { getFixtureList(): { getNext(): unknown | null } | null }): number {
  let count = 0;
  for (
    let fixture = body.getFixtureList();
    fixture;
    fixture = fixture.getNext() as typeof fixture
  ) {
    count += 1;
  }
  return count;
}

describe("Planck compound polygon fixtures", () => {
  it("assigns total mass across multiple fixtures", () => {
    const definition = centeredLShapeBody({ mass: 7 });
    const { body } = createPlanckBodyFromDefinition(definition);

    expect(body.getMass()).toBeCloseTo(7, 2);
    expect(countFixtures(body)).toBe(2);
  });

  it("uses area-weighted density for each fixture piece", () => {
    const definition = centeredLShapeBody({ mass: 7 });
    const { body } = createPlanckBodyFromDefinition(definition);
    const totalArea = totalFixtureArea(definition.fixtures!);
    const expectedDensity = 7 / totalArea;

    for (let fixture = body.getFixtureList(); fixture; fixture = fixture.getNext()) {
      expect(fixture.getDensity()).toBeCloseTo(expectedDensity, 5);
    }
  });

  it("simulates a compound L-shape resting on a floor", () => {
    const result = runSimulation(
      {
        world: { gravityX: 0, gravityY: 1, duration: 1.5, fps: 60 },
        bodies: [
          {
            bodyId: "floor",
            figmaNodeId: "floor",
            role: "static",
            shape: "rectangle",
            centerX: 200,
            centerY: 380,
            width: 400,
            height: 40,
            rotationDegrees: 0,
            mass: 0,
            friction: 0.9,
            restitution: 0.1,
          },
          centeredLShapeBody({ centerY: 80 }),
        ],
      },
      { engine: createPhysicsEngine("planck") },
    );

    const lBody = result.bodies["l-shape"]!;
    const startY = lBody.samples[0]!.y;
    const endY = lBody.samples.at(-1)!.y;

    expect(endY).toBeGreaterThan(startY);
    expect(endY).toBeLessThan(360);
  });

  it("keeps compound body center stable while rotating slightly", () => {
    const result = runSimulation(
      {
        world: { gravityX: 0, gravityY: 0, duration: 0.5, fps: 60 },
        bodies: [
          centeredLShapeBody({
            centerX: 200,
            centerY: 200,
            rotationDegrees: 15,
            mass: 2,
          }),
        ],
      },
      { engine: createPhysicsEngine("planck") },
    );

    const samples = result.bodies["l-shape"]!.samples;
    for (const sample of samples) {
      expect(sample.x).toBeCloseTo(200, 0);
      expect(sample.y).toBeCloseTo(200, 0);
    }
  });

  it("rejects polygon bodies without fixtures", () => {
    expect(() =>
      createPlanckBodyFromDefinition({
        ...centeredLShapeBody(),
        fixtures: [],
      }),
    ).toThrow(/requires at least one convex fixture/);
  });
});

describe("polygon config serialization", () => {
  it("round-trips polygon shape bodies", async () => {
    const { parsePhysicsDocument, serializePhysicsDocument } = await import(
      "../src/physics/model/serialization"
    );
    const { createEmptyPhysicsDocument } = await import(
      "../src/physics/model/physics-document"
    );

    const config = createEmptyPhysicsDocument("frame-1");
    config.bodies["body-1"] = {
      id: "body-1",
      figmaNodeId: "node-1",
      role: "dynamic",
      shape: "polygon",
      figmaType: "VECTOR",
      mass: 2,
      friction: 0.4,
      restitution: 0.3,
    };

    const parsed = parsePhysicsDocument(serializePhysicsDocument(config));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.config.bodies["body-1"]?.shape).toBe("polygon");
      expect(parsed.config.bodies["body-1"]?.figmaType).toBe("VECTOR");
    }
  });
});
