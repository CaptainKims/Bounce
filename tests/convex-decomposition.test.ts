import { describe, expect, it } from "vitest";
import {
  decomposeOutlineToConvexFixtures,
  isConvexPolygon,
  triangulatePolygon,
} from "../src/physics/geometry/convex-decomposition";
import { closedRingsFromVectorPaths } from "../src/physics/geometry/vector-outline";
import { convexFixturesFromVectorPaths } from "../src/physics/geometry/vector-path-fixtures";
import { totalFixtureArea } from "../src/physics/geometry/polygon-geometry";

describe("convex decomposition", () => {
  it("detects convex squares", () => {
    const square = [
      { x: 0, y: 0 },
      { x: 40, y: 0 },
      { x: 40, y: 30 },
      { x: 0, y: 30 },
    ];
    expect(isConvexPolygon(square)).toBe(true);
  });

  it("triangulates a concave L-shape", () => {
    const lShape = [
      { x: 0, y: 0 },
      { x: 40, y: 0 },
      { x: 40, y: 10 },
      { x: 10, y: 10 },
      { x: 10, y: 30 },
      { x: 0, y: 30 },
    ];

    expect(isConvexPolygon(lShape)).toBe(false);
    const triangles = triangulatePolygon(lShape);
    expect(triangles.length).toBeGreaterThanOrEqual(2);
    for (const triangle of triangles) {
      expect(triangle).toHaveLength(3);
    }
  });

  it("decomposes an L-shape into multiple convex fixtures", () => {
    const lShape = [
      { x: 0, y: 0 },
      { x: 40, y: 0 },
      { x: 40, y: 10 },
      { x: 10, y: 10 },
      { x: 10, y: 30 },
      { x: 0, y: 30 },
    ];

    const fixtures = decomposeOutlineToConvexFixtures(lShape);
    expect(fixtures.length).toBeGreaterThan(1);
    expect(totalFixtureArea(fixtures)).toBeCloseTo(600, 1);
  });
});

describe("vector path fixtures", () => {
  it("extracts filled rings and builds fixtures from vectorPaths", () => {
    const rings = closedRingsFromVectorPaths([
      {
        windingRule: "NONZERO",
        data: "M 0 0 L 40 0 L 40 30 L 0 30 Z",
      },
    ]);

    expect(rings).toHaveLength(1);
    expect(rings[0]).toHaveLength(4);

    const fixtures = convexFixturesFromVectorPaths([
      {
        windingRule: "NONZERO",
        data: "M 0 0 L 40 0 L 40 30 L 0 30 Z",
      },
    ]);
    expect(fixtures).toHaveLength(1);
    expect(fixtures[0]!.localVertices.length).toBeGreaterThanOrEqual(3);
  });

  it("skips open stroke-only paths without stroke geometry fallback in vectorPaths", () => {
    expect(() =>
      convexFixturesFromVectorPaths([
        {
          windingRule: "NONE",
          data: "M 0 0 L 40 0",
        },
      ]),
    ).toThrow(/no filled closed outline/i);
  });

  it("accepts stroke outlines when provided as filled stroke geometry", () => {
    const fixtures = convexFixturesFromVectorPaths([
      {
        windingRule: "NONZERO",
        data: "M 0 0 L 40 0 L 40 8 L 0 8 Z",
      },
    ]);
    expect(fixtures.length).toBeGreaterThan(0);
  });
});
