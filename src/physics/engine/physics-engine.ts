import type { Transform2D } from "../coordinates/types";
import type { BodyDefinition } from "../simulation/body-definition";

/** Identifies which physics backend implements {@link PhysicsEngine}. */
export type PhysicsEngineKind = "planck";

/** Configuration for a new simulation world. */
export interface PhysicsWorldConfig {
  /** Horizontal gravity in UI gravity units (1 unit ≈ 1000 px/s²). */
  gravityX: number;
  /** Vertical gravity in UI gravity units (positive = downward in Figma). */
  gravityY: number;
}

/** Opaque handle to a running physics world instance. */
export interface PhysicsWorldHandle {
  readonly id: string;
}

/** Kinematic state of one body in Figma physics coordinates (center, continuous °). */
export interface BodyState {
  bodyId: string;
  transform: Transform2D;
  velocityX: number;
  velocityY: number;
  angularVelocity: number;
  angleRadians: number;
}

/**
 * Backend-agnostic physics engine contract.
 *
 * Only adapter implementations (Matter, Planck) may import third-party physics
 * libraries. Callers depend on this interface and {@link createPhysicsEngine}.
 */
export interface PhysicsEngine {
  readonly kind: PhysicsEngineKind;

  createWorld(config: PhysicsWorldConfig): PhysicsWorldHandle;

  addBody(world: PhysicsWorldHandle, definition: BodyDefinition): void;

  /** Sets pose for kinematic bodies (center in Figma space, continuous °). */
  setBodyTransform(
    world: PhysicsWorldHandle,
    bodyId: string,
    transform: Transform2D,
  ): void;

  /** Advances the world by deltaMs (milliseconds). */
  step(world: PhysicsWorldHandle, deltaMs: number): void;

  getBodyStates(world: PhysicsWorldHandle): BodyState[];

  destroy(world: PhysicsWorldHandle): void;

  /**
   * Typical internal integration step size (ms) for diagnostics.
   * Used to populate SimulationResult.physicsStepMs — not a simulation parameter.
   */
  getIntegrationStepMs(config: PhysicsWorldConfig): number;
}
