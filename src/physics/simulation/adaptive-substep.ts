import {
  getMaxStepMs,
  MIN_DYNAMIC_RADIUS_TRAVEL_FRACTION,
  MIN_STATIC_TRAVEL_FRACTION,
} from "../engine/collision-config";
import type { BodyState } from "../engine/physics-engine";

export const SUBSTEP_REMAINDER_EPSILON_MS = 1e-4;

/** Hard cap so adaptive sizing cannot stall a frame in an unbounded loop. */
export const MAX_SUBSTEPS_PER_FRAME = 512;

export interface ColliderSubstepHints {
  minStaticThickness: number;
  minDynamicRadius: number;
}

export function colliderSubstepHintsFromBodies(
  bodies: readonly {
    role: "static" | "dynamic";
    shape: "rectangle" | "circle" | "polygon";
    width: number;
    height: number;
  }[],
): ColliderSubstepHints {
  let minStaticThickness = Number.POSITIVE_INFINITY;
  let minDynamicRadius = Number.POSITIVE_INFINITY;

  for (const body of bodies) {
    if (body.role === "static") {
      minStaticThickness = Math.min(
        minStaticThickness,
        Math.min(body.width, body.height),
      );
    } else if (body.shape === "circle") {
      minDynamicRadius = Math.min(
        minDynamicRadius,
        Math.min(body.width, body.height) / 2,
      );
    } else {
      minDynamicRadius = Math.min(
        minDynamicRadius,
        Math.min(body.width, body.height) / 2,
      );
    }
  }

  return { minStaticThickness, minDynamicRadius };
}

/**
 * Adaptive physics substep size (ms) for collision stability against thin
 * static colliders and fast-moving dynamic bodies.
 */
export function computeAdaptiveSubstepMs(
  gravityX: number,
  gravityY: number,
  hints: ColliderSubstepHints,
  bodyStates: readonly BodyState[],
): number {
  const baseStepMs = getMaxStepMs(gravityX, gravityY);

  let maxSpeedPxPerSec = 0;
  for (const state of bodyStates) {
    const speedPxPerSec = Math.hypot(state.velocityX, state.velocityY) * 1000;
    if (!Number.isFinite(speedPxPerSec)) {
      continue;
    }
    maxSpeedPxPerSec = Math.max(maxSpeedPxPerSec, speedPxPerSec);
  }

  if (maxSpeedPxPerSec <= 0) {
    return baseStepMs;
  }

  const travelLimits: number[] = [];
  if (Number.isFinite(hints.minStaticThickness)) {
    travelLimits.push(hints.minStaticThickness * MIN_STATIC_TRAVEL_FRACTION);
  }
  if (Number.isFinite(hints.minDynamicRadius)) {
    travelLimits.push(hints.minDynamicRadius * MIN_DYNAMIC_RADIUS_TRAVEL_FRACTION);
  }

  if (travelLimits.length === 0) {
    return baseStepMs;
  }

  const travelPx = Math.min(...travelLimits);
  const velocityStepMs = (travelPx / maxSpeedPxPerSec) * 1000;
  if (!Number.isFinite(velocityStepMs) || velocityStepMs <= 0) {
    return baseStepMs;
  }

  return Math.min(baseStepMs, velocityStepMs);
}

/** Integrate one simulation frame using fixed substeps. */
export function stepFrameWithAdaptiveSubsteps(
  stepFn: (deltaMs: number) => void,
  getBodyStates: () => BodyState[],
  frameDeltaMs: number,
  gravityX: number,
  gravityY: number,
  hints: ColliderSubstepHints,
): void {
  let remaining = frameDeltaMs;
  let substepCount = 0;

  while (
    remaining > SUBSTEP_REMAINDER_EPSILON_MS &&
    substepCount < MAX_SUBSTEPS_PER_FRAME
  ) {
    const substepMs = computeAdaptiveSubstepMs(
      gravityX,
      gravityY,
      hints,
      getBodyStates(),
    );
    const deltaMs = Math.min(remaining, Math.max(substepMs, SUBSTEP_REMAINDER_EPSILON_MS));
    stepFn(deltaMs);
    remaining -= deltaMs;
    substepCount += 1;
  }
}
