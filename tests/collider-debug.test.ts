import { describe, expect, it } from "vitest";
import {
  buildColliderDebugSnapshot,
  formatColliderDebugSnapshot,
} from "../src/physics/coordinates/collider-debug";
import { createPlanckBodyFromDefinition } from "../src/physics/engine/planck-engine";
import { figmaCornersFromCenter } from "../src/physics/coordinates/figma-transform";
import type { FigmaNodeGeometry } from "../src/physics/coordinates/types";

describe("collider debug snapshot", () => {
  it("reports matching Figma and Planck corners for a rotated rectangle", () => {
    const geometry: FigmaNodeGeometry = {
      figmaNodeId: "ramp-node",
      topLeft: { x: 0, y: 0 },
      size: { width: 320, height: 24 },
      center: { x: 200, y: 280 },
      rotationDegrees: 35,
      corners: [],
    };

    const { body } = createPlanckBodyFromDefinition({
      bodyId: "ramp",
      figmaNodeId: "ramp-node",
      role: "static",
      shape: "rectangle",
      centerX: 200,
      centerY: 280,
      width: 320,
      height: 24,
      rotationDegrees: 35,
      corners: figmaCornersFromCenter({ x: 200, y: 280 }, 320, 24, 35),
      mass: 0,
      friction: 0,
      restitution: 0,
    });

    const snapshot = buildColliderDebugSnapshot(geometry, body, {
      bodyId: "ramp",
    });

    expect(snapshot.cornersMatch).toBe(true);
    expect(snapshot.figma.rotationDegrees).toBeCloseTo(35);
    expect(snapshot.engine.rotationDegrees).toBeCloseTo(0);
    expect(formatColliderDebugSnapshot(snapshot)).toContain("corners match: yes");
  });
});
