import type { WorldDefinition } from "./body-definition";
import type { ConvexFixture } from "../geometry/convex-fixture";

export type SceneBodyRole = "static" | "dynamic" | "kinematic";

/** Pose sample for kinematic bodies — time in seconds, frame-local center coordinates. */
export interface KinematicPoseSample {
  time: number;
  centerX: number;
  centerY: number;
  rotationDegrees: number;
}

/** Canonical body entry in a simulation scene. */
export interface SceneBody {
  bodyId: string;
  figmaNodeId: string;
  role: SceneBodyRole;
  shape: "rectangle" | "circle" | "polygon";
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  rotationDegrees: number;
  corners?: { x: number; y: number }[];
  fixtures?: ConvexFixture[];
  mass: number;
  friction: number;
  restitution: number;
  initialAngularVelocity?: number;
  /** Pre-sampled poses for kinematic bodies (seconds). */
  kinematicPath?: KinematicPoseSample[];
  /** Synthetic colliders (e.g. frame walls) — excluded from bake output. */
  synthetic?: boolean;
}

/** Canonical simulation input — Figma/Motion mapping stops before this type. */
export interface SimulationScene {
  world: WorldDefinition;
  bodies: SceneBody[];
}

export function isSampledSceneBody(body: SceneBody): boolean {
  return !body.synthetic;
}

export function isSimulatedRole(role: SceneBodyRole): boolean {
  return role === "dynamic" || role === "kinematic";
}
