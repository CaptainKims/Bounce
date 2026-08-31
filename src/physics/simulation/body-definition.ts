import type { PhysicsBodyV1 } from "../model/physics-document";
import type { ConvexFixture } from "../geometry/convex-fixture";

/** Domain body definition used to construct the physics engine world. */
export interface BodyDefinition {
  bodyId: string;
  figmaNodeId: string;
  role: PhysicsBodyV1["role"];
  shape: PhysicsBodyV1["shape"];
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  rotationDegrees: number;
  corners?: { x: number; y: number }[];
  /** Convex collider pieces for polygon bodies (body-local space). */
  fixtures?: ConvexFixture[];
  mass: number;
  friction: number;
  restitution: number;
  /** Initial angular velocity in rad/ms (positive = clockwise). */
  initialAngularVelocity?: number;
}

export interface WorldDefinition {
  gravityX: number;
  gravityY: number;
  duration: number;
  fps: number;
}

export interface SimulationOptions {
  world: WorldDefinition;
  bodies: BodyDefinition[];
}

/** @deprecated Use {@link SimulationScene} — kept for diagnostic scenarios. */
export type LegacySimulationOptions = SimulationOptions;

export type { SimulationScene, SceneBody } from "./simulation-scene";
