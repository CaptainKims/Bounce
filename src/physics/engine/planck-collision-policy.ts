import { Circle, Polygon, Settings, type Shape } from "planck";

/**
 * Universal Planck (Box2D 2.3) collision representation policy.
 *
 * Applied uniformly to every body — no scene-specific geometry or contact hacks.
 * See physics-engine-factory for default engine selection (Matter until parity).
 */

/** Velocity constraint solver iterations per integration step. */
export const PLANCK_VELOCITY_ITERATIONS = 8;

/** Position constraint solver iterations per integration step. */
export const PLANCK_POSITION_ITERATIONS = 8;

/**
 * Vertices used to approximate dynamic circles. Box2D recommends rounded shapes
 * for stable sliding; Planck 2.3 has no capsule primitive. Capped at
 * {@link Settings.maxPolygonVertices} (12).
 */
export const PLANCK_DYNAMIC_CIRCLE_VERTEX_COUNT = 12;

/**
 * Box2D defaults cap translation to 2 units/step (~120 px/s at 60 Hz).
 * Pixel gravity reaches much higher speeds — raise limits once at startup.
 */
export function configurePlanckGlobalSettings(): void {
  Settings.maxTranslation = 200;
  Settings.maxRotation = 8 * Math.PI;
}

configurePlanckGlobalSettings();

/** World options shared by every Planck simulation. */
export function planckWorldOptions(gravity: { x: number; y: number }) {
  return {
    gravity,
    continuousPhysics: true,
  };
}

/**
 * Dynamic circle fixture shape. Static circles keep analytic {@link Circle}
 * geometry; dynamic circles use a regular convex polygon proxy.
 */
export function planckCircleFixtureShape(
  radius: number,
  isStatic: boolean,
): Shape {
  if (isStatic) {
    return Circle(radius);
  }

  const vertices: { x: number; y: number }[] = [];
  for (let i = 0; i < PLANCK_DYNAMIC_CIRCLE_VERTEX_COUNT; i += 1) {
    const angle = (2 * Math.PI * i) / PLANCK_DYNAMIC_CIRCLE_VERTEX_COUNT;
    vertices.push({
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    });
  }

  return Polygon(vertices);
}
