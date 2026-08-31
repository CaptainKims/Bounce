import type { BodyRoleV1, PhysicsBodyV1, WorldSettingsV1 } from "./physics-document";

export const DEFAULT_WORLD: WorldSettingsV1 = {
  gravity: { x: 0, y: 1 },
  duration: 2,
  fps: 60,
  frameBoundsAsWalls: false,
  wallThickness: 24,
};

export const DEFAULT_BODY_MATERIAL = {
  mass: 1,
  friction: 0.5,
  restitution: 0.3,
} as const;

export function defaultBodyProperties(role: BodyRoleV1): Pick<
  PhysicsBodyV1,
  "mass" | "friction" | "restitution"
> {
  return {
    mass: role === "dynamic" ? DEFAULT_BODY_MATERIAL.mass : 0,
    friction: DEFAULT_BODY_MATERIAL.friction,
    restitution: DEFAULT_BODY_MATERIAL.restitution,
  };
}

export function isDynamicRole(role: BodyRoleV1): boolean {
  return role === "dynamic";
}

export function isKinematicRole(role: BodyRoleV1): boolean {
  return role === "kinematic";
}

export const PHYSICS_LIMITS = {
  minMass: 0.001,
  maxMass: 10_000,
  minFriction: 0,
  maxFriction: 1,
  minRestitution: 0,
  maxRestitution: 1,
  minDuration: 0.1,
  maxDuration: 60,
  minFps: 1,
  maxFps: 240,
  minGravity: -50,
  maxGravity: 50,
  minWallThickness: 1,
  maxWallThickness: 200,
} as const;
