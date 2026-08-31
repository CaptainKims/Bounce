import { describe, expect, it } from "vitest";
import {
  boundsFromFixtures,
  convexFixtureFromFigmaLineNode,
  convexFixtureFromLineSegment,
  resolveStrokeWeight,
} from "../src/physics/geometry/line-stroke-geometry";
import { totalFixtureArea } from "../src/physics/geometry/polygon-geometry";

describe("line stroke geometry", () => {
  it("builds a stroke quad for a horizontal line segment", () => {
    const fixture = convexFixtureFromFigmaLineNode(100, 8);
    const bounds = boundsFromFixtures([fixture]);

    expect(bounds.width).toBeCloseTo(100, 3);
    expect(bounds.height).toBeCloseTo(8, 3);
    expect(totalFixtureArea([fixture])).toBeCloseTo(800, 1);
  });

  it("builds a square fallback for zero-length segments", () => {
    const fixture = convexFixtureFromLineSegment({ x: 10, y: 20 }, { x: 10, y: 20 }, 6);
    const bounds = boundsFromFixtures([fixture]);

    expect(bounds.width).toBeCloseTo(6, 3);
    expect(bounds.height).toBeCloseTo(6, 3);
  });

  it("rejects invisible strokes", () => {
    expect(() => resolveStrokeWeight(0)).toThrow(/stroke weight/i);
  });
});
