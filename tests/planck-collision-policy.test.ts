import { describe, expect, it } from "vitest";
import {
  PLANCK_DYNAMIC_CIRCLE_VERTEX_COUNT,
  planckCircleFixtureShape,
} from "../src/physics/engine/planck-collision-policy";

describe("Planck collision policy", () => {
  it("uses analytic circles for static fixtures", () => {
    const shape = planckCircleFixtureShape(40, true);
    expect(shape.getType()).toBe("circle");
    expect(shape.m_radius).toBe(40);
  });

  it("approximates dynamic circles with a regular convex polygon", () => {
    const shape = planckCircleFixtureShape(40, false);
    expect(shape.getType()).toBe("polygon");
    expect(shape.m_count).toBe(PLANCK_DYNAMIC_CIRCLE_VERTEX_COUNT);
  });
});
