import { describe, expect, it } from "vitest";
import {
  buildCompoundColliderDebugSnapshot,
  formatCompoundColliderDebugSnapshot,
} from "../src/physics/coordinates/collider-debug";
import { createPlanckBodyFromDefinition } from "../src/physics/engine/planck-engine";
import {
  centerFixturesAtOrigin,
} from "../src/physics/geometry/polygon-geometry";
import { lShapeFixturesUncentered } from "./fixtures/l-shape-fixtures";

describe("compound collider debug snapshot", () => {
  it("reports matching fixture rings for a compound L-shape body", () => {
    const fixtures = centerFixturesAtOrigin(lShapeFixturesUncentered());
    const definition = {
      bodyId: "l-shape",
      figmaNodeId: "l-shape-node",
      role: "static" as const,
      shape: "polygon" as const,
      centerX: 180,
      centerY: 220,
      width: 40,
      height: 40,
      rotationDegrees: 0,
      fixtures,
      mass: 0,
      friction: 0.8,
      restitution: 0.1,
    };

    const { body } = createPlanckBodyFromDefinition(definition);
    const snapshot = buildCompoundColliderDebugSnapshot(
      fixtures,
      { x: definition.centerX, y: definition.centerY },
      definition.rotationDegrees,
      body,
      { bodyId: definition.bodyId, figmaNodeId: definition.figmaNodeId },
    );

    expect(snapshot.fixtureCount).toBe(2);
    expect(snapshot.figmaRings).toHaveLength(2);
    expect(snapshot.engineRings).toHaveLength(2);
    expect(snapshot.cornersMatch).toBe(true);
    expect(formatCompoundColliderDebugSnapshot(snapshot)).toContain("corners match: yes");
  });
});
