import type { Vector2 } from "./types";

/**
 * Unit model: 1 physics unit = 1 Figma pixel.
 *
 * UI/config gravity is stored in **gravity units**. One gravity unit produces
 * 1000 px/s² (preserves existing UI semantics).
 *
 * Planck.js integrates in seconds with gravity in px/s² — see
 * {@link figmaGravityToPlanck} in planck-transform.ts.
 *
 * Matter.js (legacy backend) integrates in milliseconds with
 * {@link MATTER_GRAVITY_SCALE}.
 */
export const MATTER_GRAVITY_SCALE = 0.001;

/** One UI gravity unit equals this many px/s². */
export const GRAVITY_UNITS_TO_PX_PER_SEC2 = MATTER_GRAVITY_SCALE * 1_000_000;

/** Converts config gravity (gravity units) to engine-neutral gravity vector (1:1 units). */
export function figmaGravityToEngine(gravity: Vector2): Vector2 {
  return { x: gravity.x, y: gravity.y };
}

/** Effective acceleration in px/s² for a Matter gravity vector component. */
export function effectiveAccelerationPxPerSec2(
  gravityComponent: number,
): number {
  return gravityComponent * GRAVITY_UNITS_TO_PX_PER_SEC2;
}
