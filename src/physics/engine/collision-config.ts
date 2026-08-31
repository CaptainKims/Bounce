/** Target physics update rate scaled by gravity magnitude. */
export const BASE_PHYSICS_HZ = 60;

/** Minimum physics tick rate for collision stability. */
export const MIN_PHYSICS_HZ = 1200;

/** Max travel per substep as a fraction of the thinnest static collider thickness. */
export const MIN_STATIC_TRAVEL_FRACTION = 0.02;

/** Max travel per substep as a fraction of the smallest dynamic body radius. */
export const MIN_DYNAMIC_RADIUS_TRAVEL_FRACTION = 0.35;

export function getMaxStepMs(gravityX: number, gravityY: number): number {
  const gravityFactor = Math.max(1, Math.hypot(gravityX, gravityY));
  const gravityStepMs = 1000 / (BASE_PHYSICS_HZ * gravityFactor);
  const minStepMs = 1000 / MIN_PHYSICS_HZ;
  return Math.min(gravityStepMs, minStepMs);
}
