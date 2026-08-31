import { describe, expect, it } from "vitest";
import { buildKinematicPoseSamples, centerPoseGeometryWithOrigin } from "../src/motion/motion-keyframe-math";
import { runSimulation } from "../src/physics/simulation/simulator";
import type { KinematicPoseSample } from "../src/physics/simulation/simulation-scene";

function movingPlatformPath(
  duration: number,
  fps: number,
): KinematicPoseSample[] {
  const stepCount = Math.max(1, Math.round(duration * fps));
  const samples: KinematicPoseSample[] = [];

  for (let step = 0; step <= stepCount; step += 1) {
    const time = step / fps;
    samples.push({
      time,
      centerX: 200 + time * 40,
      centerY: 220,
      rotationDegrees: 0,
    });
  }

  return samples;
}

function rotatingStickPath(
  geometry: {
    centerX: number;
    centerY: number;
    width: number;
    height: number;
    rotationDegrees: number;
  },
  duration: number,
  fps: number,
  targetRotation: number,
  source: "manual" | "animations" = "manual",
): KinematicPoseSample[] {
  return buildKinematicPoseSamples(
    centerPoseGeometryWithOrigin({ ...geometry, shape: "rectangle" }),
    {
      translationX: { baseValue: 0, tracks: [] },
      translationY: { baseValue: 0, tracks: [] },
        rotation: {
          baseValue: 0,
          tracks: [
            {
              operation: "OFFSET",
              keyframes: [
                { timelinePosition: 0, value: 0, easing: "LINEAR" },
                { timelinePosition: duration, value: targetRotation, easing: "LINEAR" },
              ],
            },
          ],
        },
        source,
      },
    duration,
    fps,
  );
}

describe("kinematic + dynamic simulation", () => {
  it("dynamic ball interacts with a moving kinematic platform", () => {
    const duration = 2;
    const fps = 60;

    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration, fps },
      bodies: [
        {
          bodyId: "platform",
          figmaNodeId: "platform-node",
          role: "kinematic",
          shape: "rectangle",
          centerX: 200,
          centerY: 220,
          width: 240,
          height: 24,
          rotationDegrees: 0,
          mass: 0,
          friction: 1,
          restitution: 0,
          kinematicPath: movingPlatformPath(duration, fps),
        },
        {
          bodyId: "ball",
          figmaNodeId: "ball-node",
          role: "dynamic",
          shape: "circle",
          centerX: 200,
          centerY: 80,
          width: 40,
          height: 40,
          rotationDegrees: 0,
          mass: 1,
          friction: 1,
          restitution: 0,
        },
      ],
    });

    const ball = result.bodies.ball!;
    const platform = result.bodies.platform!;
    const maxY = Math.max(...ball.samples.map((sample) => sample.y));
    const platformMoved =
      platform.samples.at(-1)!.x - platform.samples[0]!.x;

    expect(platformMoved).toBeGreaterThan(50);
    expect(platform.samples.at(-1)!.x).toBeGreaterThan(250);
    expect(maxY).toBeGreaterThan(180);
    expect(maxY).toBeLessThan(240);
  });

  it("dynamic ball lands on a rotating kinematic stick (center pivot)", () => {
    const duration = 1.5;
    const fps = 60;
    const stick = {
      centerX: 200,
      centerY: 300,
      width: 320,
      height: 24,
      rotationDegrees: 0,
    };

    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration, fps },
      bodies: [
        {
          bodyId: "stick",
          figmaNodeId: "stick-node",
          role: "kinematic",
          shape: "rectangle",
          ...stick,
          mass: 0,
          friction: 0.8,
          restitution: 0.1,
          kinematicPath: rotatingStickPath(stick, duration, fps, 35),
        },
        {
          bodyId: "ball",
          figmaNodeId: "ball-node",
          role: "dynamic",
          shape: "circle",
          centerX: 200,
          centerY: 80,
          width: 40,
          height: 40,
          rotationDegrees: 0,
          mass: 1,
          friction: 0.5,
          restitution: 0.2,
        },
      ],
    });

    const ball = result.bodies.ball!;
    const stickSamples = result.bodies.stick!.samples;
    const maxY = Math.max(...ball.samples.map((sample) => sample.y));

    expect(stickSamples.some((sample) => Math.abs(sample.rotation) > 10)).toBe(
      true,
    );

    expect(maxY).toBeGreaterThan(220);
    expect(maxY).toBeLessThan(310);
  });

  it("dynamic ball lands on a rotating stick when tracks use animations source", () => {
    const duration = 1.5;
    const fps = 60;
    const stick = {
      centerX: 200,
      centerY: 300,
      width: 320,
      height: 24,
      rotationDegrees: 0,
    };

    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration, fps },
      bodies: [
        {
          bodyId: "stick",
          figmaNodeId: "stick-node",
          role: "kinematic",
          shape: "rectangle",
          ...stick,
          mass: 0,
          friction: 0.8,
          restitution: 0.1,
          kinematicPath: rotatingStickPath(stick, duration, fps, 35, "animations"),
        },
        {
          bodyId: "ball",
          figmaNodeId: "ball-node",
          role: "dynamic",
          shape: "circle",
          centerX: 200,
          centerY: 80,
          width: 40,
          height: 40,
          rotationDegrees: 0,
          mass: 1,
          friction: 0.5,
          restitution: 0.2,
        },
      ],
    });

    const ball = result.bodies.ball!;
    const maxY = Math.max(...ball.samples.map((sample) => sample.y));

    expect(maxY).toBeGreaterThan(220);
    expect(maxY).toBeLessThan(310);
  });

  it("dynamic ball lands on a vertically moving kinematic platform", () => {
    const duration = 2;
    const fps = 60;
    const initialPlatformY = 400;
    const finalPlatformY = 220;

    const stepCount = Math.max(1, Math.round(duration * fps));
    const kinematicPath: KinematicPoseSample[] = [];
    for (let step = 0; step <= stepCount; step += 1) {
      const time = step / fps;
      const t = time / duration;
      kinematicPath.push({
        time,
        centerX: 200,
        centerY: initialPlatformY + (finalPlatformY - initialPlatformY) * t,
        rotationDegrees: 0,
      });
    }

    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration, fps },
      bodies: [
        {
          bodyId: "platform",
          figmaNodeId: "platform-node",
          role: "kinematic",
          shape: "rectangle",
          centerX: 200,
          centerY: initialPlatformY,
          width: 240,
          height: 24,
          rotationDegrees: 0,
          mass: 0,
          friction: 1,
          restitution: 0,
          kinematicPath,
        },
        {
          bodyId: "ball",
          figmaNodeId: "ball-node",
          role: "dynamic",
          shape: "circle",
          centerX: 200,
          centerY: 80,
          width: 40,
          height: 40,
          rotationDegrees: 0,
          mass: 1,
          friction: 1,
          restitution: 0,
        },
      ],
    });

    const ball = result.bodies.ball!;
    const platform = result.bodies.platform!;
    const maxY = Math.max(...ball.samples.map((sample) => sample.y));
    const platformMovedY =
      platform.samples.at(-1)!.y - platform.samples[0]!.y;
    const ghostStaticPlatformTop = initialPlatformY - 12;

    expect(platformMovedY).toBeLessThan(-150);
    expect(maxY).toBeGreaterThan(180);
    // A static ghost at the spawn Y would stop the ball near ~388; kinematic
    // translation must collide at the platform's current pose instead.
    expect(maxY).toBeLessThan(ghostStaticPlatformTop - 20);
  });

  it("dynamic ball collides with stick driven by separate composed translation axes", () => {
    const duration = 2;
    const fps = 60;
    const stick = {
      centerX: 500,
      centerY: 611,
      width: 320,
      height: 24,
      rotationDegrees: -19,
    };

    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration, fps },
      bodies: [
        {
          bodyId: "stick",
          figmaNodeId: "stick-node",
          role: "kinematic",
          shape: "rectangle",
          ...stick,
          mass: 0,
          friction: 0.8,
          restitution: 0.1,
          kinematicPath: buildKinematicPoseSamples(
            centerPoseGeometryWithOrigin({ ...stick, shape: "rectangle" }),
            {
              translationX: {
                baseValue: 0,
                tracks: [
                  {
                    operation: "OFFSET",
                    keyframes: [
                      { timelinePosition: 0, value: 0, easing: "LINEAR" },
                      { timelinePosition: duration, value: 42, easing: "LINEAR" },
                    ],
                  },
                ],
              },
              translationY: {
                baseValue: 0,
                tracks: [
                  {
                    operation: "OFFSET",
                    keyframes: [
                      { timelinePosition: 0, value: 0, easing: "LINEAR" },
                      {
                        timelinePosition: duration,
                        value: -(stick.centerY - 144),
                        easing: "LINEAR",
                      },
                    ],
                  },
                ],
              },
              rotation: {
                baseValue: 0,
                tracks: [
                  {
                    operation: "OFFSET",
                    keyframes: [
                      { timelinePosition: 0, value: 0, easing: "LINEAR" },
                      { timelinePosition: duration, value: 40, easing: "LINEAR" },
                    ],
                  },
                ],
              },
              source: "animations",
            },
            duration,
            fps,
          ),
        },
        {
          bodyId: "ball",
          figmaNodeId: "ball-node",
          role: "dynamic",
          shape: "circle",
          centerX: 500,
          centerY: 200,
          width: 40,
          height: 40,
          rotationDegrees: 0,
          mass: 1,
          friction: 0.5,
          restitution: 0.2,
        },
      ],
    });

    const ball = result.bodies.ball!;
    const stickSamples = result.bodies.stick!.samples;
    const maxY = Math.max(...ball.samples.map((sample) => sample.y));
    const spawnStickTop = stick.centerY - stick.height / 2;

    expect(stickSamples.at(-1)!.y).toBeLessThan(stick.centerY - 200);
    expect(maxY).toBeLessThan(spawnStickTop - 10);
  });

  it("dynamic ball collides with stick at translated Y, not spawn Y", () => {
    const duration = 2;
    const fps = 60;
    const stick = {
      centerX: 500,
      centerY: 611,
      width: 320,
      height: 24,
      rotationDegrees: -19,
    };
    const finalCenterY = 144;

    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration, fps },
      bodies: [
        {
          bodyId: "stick",
          figmaNodeId: "stick-node",
          role: "kinematic",
          shape: "rectangle",
          ...stick,
          mass: 0,
          friction: 0.8,
          restitution: 0.1,
          kinematicPath: buildKinematicPoseSamples(
            centerPoseGeometryWithOrigin({ ...stick, shape: "rectangle" }),
            {
              translationX: {
                baseValue: 0,
                tracks: [
                  {
                    operation: "OFFSET",
                    keyframes: [
                      { timelinePosition: 0, value: 0, easing: "LINEAR" },
                      { timelinePosition: duration, value: 42, easing: "LINEAR" },
                    ],
                  },
                ],
              },
              translationY: {
                baseValue: 0,
                tracks: [
                  {
                    operation: "OFFSET",
                    keyframes: [
                      { timelinePosition: 0, value: 0, easing: "LINEAR" },
                      {
                        timelinePosition: duration,
                        value: finalCenterY - stick.centerY,
                        easing: "LINEAR",
                      },
                    ],
                  },
                ],
              },
              rotation: {
                baseValue: 0,
                tracks: [
                  {
                    operation: "OFFSET",
                    keyframes: [
                      { timelinePosition: 0, value: 0, easing: "LINEAR" },
                      { timelinePosition: duration, value: 41, easing: "LINEAR" },
                    ],
                  },
                ],
              },
              source: "manual",
            },
            duration,
            fps,
          ),
        },
        {
          bodyId: "ball",
          figmaNodeId: "ball-node",
          role: "dynamic",
          shape: "circle",
          centerX: 500,
          centerY: 200,
          width: 40,
          height: 40,
          rotationDegrees: 0,
          mass: 1,
          friction: 0.5,
          restitution: 0.2,
        },
      ],
    });

    const ball = result.bodies.ball!;
    const stickSamples = result.bodies.stick!.samples;
    const maxY = Math.max(...ball.samples.map((sample) => sample.y));
    const spawnStickTop = stick.centerY - stick.height / 2;
    const finalStickY = stickSamples.at(-1)!.y;

    expect(finalStickY).toBeLessThan(stick.centerY - 200);
    expect(maxY).toBeLessThan(spawnStickTop - 10);
    expect(maxY).toBeGreaterThan(finalStickY - 80);
  });

  it("dynamic ball follows a translating and rotating kinematic stick", () => {
    const duration = 2;
    const fps = 60;
    const stick = {
      centerX: 200,
      centerY: 300,
      width: 320,
      height: 24,
      rotationDegrees: 0,
    };

    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration, fps },
      bodies: [
        {
          bodyId: "stick",
          figmaNodeId: "stick-node",
          role: "kinematic",
          shape: "rectangle",
          ...stick,
          mass: 0,
          friction: 0.8,
          restitution: 0.1,
          kinematicPath: buildKinematicPoseSamples(
            centerPoseGeometryWithOrigin({ ...stick, shape: "rectangle" }),
            {
              translationX: {
                baseValue: 0,
                tracks: [
                  {
                    operation: "OFFSET",
                    keyframes: [
                      { timelinePosition: 0, value: 0, easing: "LINEAR" },
                      { timelinePosition: duration, value: 180, easing: "LINEAR" },
                    ],
                  },
                ],
              },
              translationY: { baseValue: 0, tracks: [] },
              rotation: {
                baseValue: 0,
                tracks: [
                  {
                    operation: "OFFSET",
                    keyframes: [
                      { timelinePosition: 0, value: 0, easing: "LINEAR" },
                      { timelinePosition: duration, value: 25, easing: "LINEAR" },
                    ],
                  },
                ],
              },
              source: "manual",
            },
            duration,
            fps,
          ),
        },
        {
          bodyId: "ball",
          figmaNodeId: "ball-node",
          role: "dynamic",
          shape: "circle",
          centerX: 200,
          centerY: 80,
          width: 40,
          height: 40,
          rotationDegrees: 0,
          mass: 1,
          friction: 0.5,
          restitution: 0.2,
        },
      ],
    });

    const stickSamples = result.bodies.stick!.samples;
    const ball = result.bodies.ball!;
    const stickMovedX = stickSamples.at(-1)!.x - stickSamples[0]!.x;
    const maxY = Math.max(...ball.samples.map((sample) => sample.y));

    expect(stickMovedX).toBeGreaterThan(100);
    expect(stickSamples.at(-1)!.x).toBeGreaterThan(350);
    expect(maxY).toBeGreaterThan(220);
  });

  it("dynamic ball collides with kinematic stick when scene body includes corner geometry", () => {
    const duration = 1.5;
    const fps = 60;
    const stick = centerPoseGeometryWithOrigin({
      centerX: 200,
      centerY: 300,
      width: 320,
      height: 24,
      rotationDegrees: 0,
      shape: "rectangle" as const,
    });

    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration, fps },
      bodies: [
        {
          bodyId: "stick",
          figmaNodeId: "stick-node",
          role: "kinematic",
          shape: "rectangle",
          centerX: stick.centerX,
          centerY: stick.centerY,
          width: stick.width,
          height: stick.height,
          rotationDegrees: stick.rotationDegrees,
          corners: [
            { x: 40, y: 288 },
            { x: 360, y: 288 },
            { x: 360, y: 312 },
            { x: 40, y: 312 },
          ],
          mass: 0,
          friction: 0.8,
          restitution: 0.1,
          kinematicPath: rotatingStickPath(stick, duration, fps, 0),
        },
        {
          bodyId: "ball",
          figmaNodeId: "ball-node",
          role: "dynamic",
          shape: "circle",
          centerX: 200,
          centerY: 80,
          width: 40,
          height: 40,
          rotationDegrees: 0,
          mass: 1,
          friction: 0.5,
          restitution: 0.2,
        },
      ],
    });

    const ball = result.bodies.ball!;
    const maxY = Math.max(...ball.samples.map((sample) => sample.y));

    expect(maxY).toBeGreaterThan(220);
    expect(maxY).toBeLessThan(320);
  });

  it("ball rolls down a rotating kinematic ramp in the slope direction", () => {
    const duration = 2;
    const fps = 60;
    const stick = {
      centerX: 200,
      centerY: 300,
      width: 320,
      height: 24,
      rotationDegrees: 0,
    };

    const result = runSimulation({
      world: { gravityX: 0, gravityY: 1, duration, fps },
      bodies: [
        {
          bodyId: "ramp",
          figmaNodeId: "ramp-node",
          role: "kinematic",
          shape: "rectangle",
          ...stick,
          mass: 0,
          friction: 0.9,
          restitution: 0.05,
          kinematicPath: rotatingStickPath(stick, duration, fps, -35),
        },
        {
          bodyId: "ball",
          figmaNodeId: "ball-node",
          role: "dynamic",
          shape: "circle",
          centerX: 160,
          centerY: 80,
          width: 40,
          height: 40,
          rotationDegrees: 0,
          mass: 1,
          friction: 0.6,
          restitution: 0.1,
        },
      ],
    });

    const ball = result.bodies.ball!;
    const final = ball.samples.at(-1)!;
    const maxY = Math.max(...ball.samples.map((sample) => sample.y));

    expect(maxY).toBeGreaterThan(250);
    expect(final.x).toBeGreaterThan(160);
    expect(final.vx ?? 0).toBeGreaterThan(0);
  });
});
