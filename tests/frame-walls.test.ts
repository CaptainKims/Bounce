import { describe, expect, it } from "vitest";
import {
  buildFrameWallBodies,
  FRAME_WALL_BODY_IDS,
} from "../src/physics/simulation/frame-wall-builder";
import { runSimulation } from "../src/physics/simulation/simulator";

describe("frame boundary walls", () => {
  it("builds four synthetic static walls for a frame", () => {
    const walls = buildFrameWallBodies({
      frameWidth: 400,
      frameHeight: 300,
      thickness: 24,
    });

    expect(walls).toHaveLength(4);
    expect(walls.every((wall) => wall.role === "static")).toBe(true);
    expect(walls.every((wall) => wall.synthetic)).toBe(true);
    expect(walls.map((wall) => wall.bodyId)).toEqual([
      FRAME_WALL_BODY_IDS.top,
      FRAME_WALL_BODY_IDS.bottom,
      FRAME_WALL_BODY_IDS.left,
      FRAME_WALL_BODY_IDS.right,
    ]);
  });

  it("keeps a dynamic body inside the frame when walls are enabled", () => {
    const frameWidth = 400;
    const frameHeight = 400;
    const walls = buildFrameWallBodies({ frameWidth, frameHeight, thickness: 24 });

    const withoutWalls = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration: 1, fps: 60 },
      bodies: [
        {
          bodyId: "ball",
          figmaNodeId: "ball",
          role: "dynamic",
          shape: "circle",
          centerX: 200,
          centerY: 80,
          width: 60,
          height: 60,
          rotationDegrees: 0,
          mass: 1,
          friction: 0.4,
          restitution: 0.2,
        },
      ],
    });

    const withWalls = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration: 1, fps: 60 },
      bodies: [
        {
          bodyId: "ball",
          figmaNodeId: "ball",
          role: "dynamic",
          shape: "circle",
          centerX: 200,
          centerY: 80,
          width: 60,
          height: 60,
          rotationDegrees: 0,
          mass: 1,
          friction: 0.4,
          restitution: 0.2,
        },
        ...walls,
      ],
    });

    const freeFinalY = withoutWalls.bodies.ball!.samples.at(-1)!.y;
    const walledFinalY = withWalls.bodies.ball!.samples.at(-1)!.y;

    expect(walledFinalY).toBeLessThan(freeFinalY);
    expect(walledFinalY).toBeLessThan(frameHeight);
    expect(withWalls.bodies[FRAME_WALL_BODY_IDS.bottom]).toBeUndefined();
  });
});
