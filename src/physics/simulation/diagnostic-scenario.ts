import type { BodyDefinition } from "./body-definition";
import type { SimulationScene } from "./simulation-scene";
import { figmaCornersFromCenter } from "../coordinates/figma-transform";

/** Shared ramp geometry used in collision/diagnostic scenarios. */
export function createRotatedRampBodies(
  rampRotationDegrees = -35,
  rampWidth = 320,
  rampHeight = 24,
  rampCenter = { x: 200, y: 280 },
): BodyDefinition {
  return {
    bodyId: "ramp",
    figmaNodeId: "ramp-node",
    role: "static",
    shape: "rectangle",
    centerX: rampCenter.x,
    centerY: rampCenter.y,
    width: rampWidth,
    height: rampHeight,
    rotationDegrees: rampRotationDegrees,
    corners: figmaCornersFromCenter(
      rampCenter,
      rampWidth,
      rampHeight,
      rampRotationDegrees,
    ),
    mass: 0,
    friction: 0.9,
    restitution: 0.2,
  };
}

/**
 * Minimal deterministic scenario: one 60×60 dynamic box, horizontal floor,
 * zero friction/restitution, no initial velocity or rotation.
 */
export function createVerticalDropDiagnostic(
  overrides?: Partial<SimulationScene["world"]>,
): SimulationScene {
  const world = {
    gravityX: 0,
    gravityY: 1,
    duration: 1.5,
    fps: 60,
    ...overrides,
  };

  const bodies: BodyDefinition[] = [
    {
      bodyId: "floor",
      figmaNodeId: "floor-node",
      role: "static",
      shape: "rectangle",
      centerX: 200,
      centerY: 300,
      width: 400,
      height: 20,
      rotationDegrees: 0,
      corners: figmaCornersFromCenter({ x: 200, y: 300 }, 400, 20, 0),
      mass: 0,
      friction: 0,
      restitution: 0,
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
      friction: 0,
      restitution: 0,
    },
  ];

  return { world, bodies };
}

/** Phase 6 TEST 2 — dynamic box lands on a rotated static ramp. */
export function createRotatedRampBoxDropDiagnostic(
  overrides?: Partial<SimulationScene["world"]>,
): SimulationScene {
  const world = {
    gravityX: 0,
    gravityY: 1,
    duration: 1.5,
    fps: 60,
    ...overrides,
  };

  return {
    world,
    bodies: [
      createRotatedRampBodies(-35, 320, 80),
      {
        bodyId: "box",
        figmaNodeId: "box-node",
        role: "dynamic",
        shape: "rectangle",
        centerX: 200,
        centerY: 80,
        width: 60,
        height: 60,
        rotationDegrees: 0,
        corners: figmaCornersFromCenter({ x: 200, y: 80 }, 60, 60, 0),
        mass: 1,
        friction: 0.5,
        restitution: 0.2,
      },
    ],
  };
}

/** Phase 6 TEST 2 variant — circle on rotated ramp (primary collision regression). */
export function createRotatedRampCircleDropDiagnostic(
  overrides?: Partial<SimulationScene["world"]>,
): SimulationScene {
  const world = {
    gravityX: 0,
    gravityY: 1,
    duration: 1.5,
    fps: 60,
    ...overrides,
  };

  return {
    world,
    bodies: [
      createRotatedRampBodies(),
      {
        bodyId: "ball",
        figmaNodeId: "ball-node",
        role: "dynamic",
        shape: "circle",
        centerX: 200,
        centerY: 80,
        width: 80,
        height: 80,
        rotationDegrees: 0,
        mass: 1,
        friction: 0.4,
        restitution: 0.4,
      },
    ],
  };
}

/** Phase 6 TEST 3 — free spin with initial angular velocity, no gravity. */
export function createSpinningBoxDiagnostic(
  angularVelocityRadPerMs: number,
  overrides?: Partial<SimulationScene["world"]>,
): SimulationScene {
  const world = {
    gravityX: 0,
    gravityY: 0,
    duration: 2,
    fps: 60,
    ...overrides,
  };

  return {
    world,
    bodies: [
      {
        bodyId: "box",
        figmaNodeId: "box-node",
        role: "dynamic",
        shape: "rectangle",
        centerX: 200,
        centerY: 200,
        width: 60,
        height: 60,
        rotationDegrees: 0,
        corners: figmaCornersFromCenter({ x: 200, y: 200 }, 60, 60, 0),
        mass: 1,
        friction: 0,
        restitution: 0,
        initialAngularVelocity: angularVelocityRadPerMs,
      },
    ],
  };
}

/** Phase 6 TEST 4 — compare bounce height at different restitution values. */
export function createRestitutionBounceDiagnostic(
  restitution: number,
  overrides?: Partial<SimulationScene["world"]>,
): SimulationScene {
  const world = {
    gravityX: 0,
    gravityY: 1,
    duration: 2,
    fps: 60,
    ...overrides,
  };

  return {
    world,
    bodies: [
      {
        bodyId: "floor",
        figmaNodeId: "floor-node",
        role: "static",
        shape: "rectangle",
        centerX: 200,
        centerY: 320,
        width: 400,
        height: 20,
        rotationDegrees: 0,
        corners: figmaCornersFromCenter({ x: 200, y: 320 }, 400, 20, 0),
        mass: 0,
        friction: 0,
        restitution,
      },
      {
        bodyId: "ball",
        figmaNodeId: "ball-node",
        role: "dynamic",
        shape: "circle",
        centerX: 200,
        centerY: 120,
        width: 60,
        height: 60,
        rotationDegrees: 0,
        mass: 1,
        friction: 0,
        restitution,
      },
    ],
  };
}

/** Phase 6 TEST 5 — box slides on a floor under diagonal gravity; friction reduces travel. */
export function createFrictionSlideDiagnostic(
  friction: number,
  overrides?: Partial<SimulationScene["world"]>,
): SimulationScene {
  const world = {
    gravityX: 0.5,
    gravityY: 1,
    duration: 2,
    fps: 60,
    ...overrides,
  };

  return {
    world,
    bodies: [
      {
        bodyId: "floor",
        figmaNodeId: "floor-node",
        role: "static",
        shape: "rectangle",
        centerX: 200,
        centerY: 300,
        width: 400,
        height: 20,
        rotationDegrees: 0,
        corners: figmaCornersFromCenter({ x: 200, y: 300 }, 400, 20, 0),
        mass: 0,
        friction,
        restitution: 0,
      },
      {
        bodyId: "box",
        figmaNodeId: "box-node",
        role: "dynamic",
        shape: "rectangle",
        centerX: 200,
        centerY: 120,
        width: 60,
        height: 60,
        rotationDegrees: 0,
        corners: figmaCornersFromCenter({ x: 200, y: 120 }, 60, 60, 0),
        mass: 1,
        friction,
        restitution: 0,
      },
    ],
  };
}

/** Lowest Y (highest on screen) reached during the first upward bounce after landing. */
export function firstBounceApexY(
  samples: { y: number; vy: number }[],
  floorRestY: number,
): number | null {
  let landed = false;
  let apex = Number.POSITIVE_INFINITY;

  for (const sample of samples) {
    if (!landed && sample.y >= floorRestY - 1) {
      landed = true;
      continue;
    }

    if (landed && sample.vy < 0) {
      apex = Math.min(apex, sample.y);
    }

    if (
      landed &&
      Number.isFinite(apex) &&
      sample.vy > 0 &&
      sample.y > apex + 10
    ) {
      break;
    }
  }

  return Number.isFinite(apex) ? apex : null;
}
