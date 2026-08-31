import type { PhysicsEngineKind } from "./physics-engine";
import { createPlanckPhysicsEngine } from "./planck-engine";

/**
 * Default physics backend — Box2D (Planck), aligned with Newton 3.
 *
 * Planck uses a universal collision-representation policy (see planck-collision-policy.ts).
 * Known limitation: thin convex static vs large dynamic pairs (documented in tests).
 */
export const DEFAULT_PHYSICS_ENGINE_KIND: PhysicsEngineKind = "planck";

let activeEngineKind: PhysicsEngineKind = DEFAULT_PHYSICS_ENGINE_KIND;

/** Returns the engine kind used by {@link createPhysicsEngine} when none is specified. */
export function getActivePhysicsEngineKind(): PhysicsEngineKind {
  return activeEngineKind;
}

/**
 * Selects the default physics backend for subsequent {@link createPhysicsEngine} calls.
 * Intended for tests and future UI toggle.
 */
export function setActivePhysicsEngineKind(kind: PhysicsEngineKind): void {
  activeEngineKind = kind;
}

/**
 * Creates a physics engine instance.
 *
 * @param kind — Backend to use. Defaults to {@link getActivePhysicsEngineKind}.
 */
export function createPhysicsEngine(
  kind: PhysicsEngineKind = activeEngineKind,
) {
  if (kind !== "planck") {
    throw new Error(`Unknown physics engine kind: ${kind as string}`);
  }
  return createPlanckPhysicsEngine();
}
