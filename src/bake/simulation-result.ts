/**
 * Pure simulation output — no Figma or third-party physics types.
 * Populated by the simulator, consumed by the bake layer.
 */

import type { PhysicsEngineKind } from "../physics/engine/physics-engine";

/** Kinematic sample in frame-local pixel space. */
export interface PhysicsSample {
  time: number;
  /** Body center X (px). */
  x: number;
  /** Body center Y (px). */
  y: number;
  /** Continuous rotation in degrees (NOT wrapped to [-180, 180]). */
  rotation: number;
  /** Rotation in radians (same convention as rotation). */
  angleRadians: number;
  /** Linear velocity X (px/ms). */
  vx: number;
  /** Linear velocity Y (px/ms). */
  vy: number;
  /** Angular velocity (rad/ms). */
  angularVelocity: number;
}

/** @deprecated Use PhysicsSample — kept as alias for bake keyframe input. */
export type TransformSample = Pick<
  PhysicsSample,
  "time" | "x" | "y" | "rotation"
>;

export interface BodySimulationSamples {
  bodyId: string;
  figmaNodeId: string;
  role: "static" | "dynamic" | "kinematic";
  shape: "rectangle" | "circle" | "polygon";
  width: number;
  height: number;
  initialTransform: TransformSample;
  samples: PhysicsSample[];
}

export interface SimulationResult {
  duration: number;
  fps: number;
  /** Simulation frame delta (ms). */
  sampleIntervalMs: number;
  /** Typical engine integration substep (ms) — diagnostic metadata. */
  physicsStepMs: number;
  /** Backend that produced this result. */
  engineKind: PhysicsEngineKind;
  bodies: Record<string, BodySimulationSamples>;
}
