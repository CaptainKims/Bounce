import { describe, expect, it } from "vitest";
import { rebaseSimulationToNodeGeometry } from "../src/bake/simulation-rebase";
import type { BodySimulationSamples } from "../src/bake/simulation-result";
import {
  createLayoutSnapshot,
  restoreLayoutSnapshot,
} from "../src/main/persistence/layout-snapshot";

describe("rebaseSimulationToNodeGeometry", () => {
  it("aligns t=0 samples with the node geometry on canvas", () => {
    const body: BodySimulationSamples = {
      bodyId: "body-1",
      figmaNodeId: "node-1",
      role: "dynamic",
      shape: "rectangle",
      width: 80,
      height: 80,
      initialTransform: { time: 0, x: 100, y: 100, rotation: 0 },
      samples: [
        {
          time: 0,
          x: 100,
          y: 100,
          rotation: 0,
          angleRadians: 0,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
        },
        {
          time: 1,
          x: 130,
          y: 150,
          rotation: 20,
          angleRadians: 0,
          vx: 0,
          vy: 0,
          angularVelocity: 0,
        },
      ],
    };

    const rebased = rebaseSimulationToNodeGeometry(body, {
      figmaNodeId: "node-1",
      topLeft: { x: 120, y: 120 },
      size: { width: 80, height: 80 },
      center: { x: 160, y: 160 },
      rotationDegrees: 5,
    });

    expect(rebased.samples[0]).toMatchObject({
      x: 160,
      y: 160,
      rotation: 5,
    });
    expect(rebased.samples[1]).toMatchObject({
      x: 190,
      y: 210,
      rotation: 25,
    });
  });
});

describe("layout snapshot", () => {
  it("round-trips transform data through JSON", () => {
    const snapshot = {
      version: 1 as const,
      nodes: {
        "node-1": {
          relativeTransform: [
            [1, 0, 100],
            [0, 1, 50],
          ] as Transform,
          width: 80,
          height: 80,
        },
      },
    };

    const parsed = JSON.parse(JSON.stringify(snapshot));
    expect(parsed.nodes["node-1"].relativeTransform[0][2]).toBe(100);
    expect(createLayoutSnapshot).toBeDefined();
    expect(restoreLayoutSnapshot).toBeDefined();
  });
});
