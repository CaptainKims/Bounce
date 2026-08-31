import { describe, expect, it } from "vitest";
import { runSimulation } from "../src/physics/simulation/simulator";
import type { BodyDefinition } from "../src/physics/simulation/body-definition";
import { figmaCornersFromCenter } from "../src/physics/coordinates/figma-transform";

function makeDropScene(restitution = 0.3): BodyDefinition[] {
  return [
    {
      bodyId: "floor",
      figmaNodeId: "floor-node",
      role: "static",
      shape: "rectangle",
      centerX: 200,
      centerY: 380,
      width: 400,
      height: 40,
      rotationDegrees: 0,
      corners: figmaCornersFromCenter({ x: 200, y: 380 }, 400, 40, 0),
      mass: 0,
      friction: 0.8,
      restitution: 0.1,
    },
    {
      bodyId: "box",
      figmaNodeId: "box-node",
      role: "dynamic",
      shape: "rectangle",
      centerX: 200,
      centerY: 100,
      width: 60,
      height: 60,
      rotationDegrees: 0,
      corners: figmaCornersFromCenter({ x: 200, y: 100 }, 60, 60, 0),
      mass: 1,
      friction: 0.4,
      restitution,
    },
  ];
}

describe("runSimulation", () => {
  it("produces deterministic samples for a drop scenario", () => {
    const options = {
      world: { gravityX: 0, gravityY: 1, duration: 1, fps: 30 },
      bodies: makeDropScene(0.3),
    };

    const first = runSimulation(options);
    const second = runSimulation(options);

    expect(first.bodies.box?.samples.length).toBe(31);
    expect(second.bodies.box?.samples).toEqual(first.bodies.box?.samples);
  });

  it("moves a dynamic body downward under gravity", () => {
    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration: 0.5, fps: 30 },
      bodies: makeDropScene(),
    });

    const box = result.bodies.box;
    expect(box).toBeDefined();

    const initialY = box!.initialTransform.y;
    const finalY = box!.samples[box!.samples.length - 1].y;
    expect(finalY).toBeGreaterThan(initialY);

    // Should hit the floor rather than fall indefinitely.
    expect(finalY).toBeLessThan(360);
  });

  it("produces different trajectories when restitution changes", () => {
    const low = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration: 1.2, fps: 60 },
      bodies: makeDropScene(0.1),
    });
    const high = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration: 1.2, fps: 60 },
      bodies: makeDropScene(0.9),
    });

    expect(low.bodies.box!.samples).not.toEqual(high.bodies.box!.samples);
  });

  it("requires at least one dynamic body", () => {
    expect(() =>
      runSimulation({
        world: { gravityX: 0, gravityY: 1, duration: 1, fps: 30 },
        bodies: [makeDropScene()[0]],
      }),
    ).toThrow(/dynamic body/i);
  });
});
