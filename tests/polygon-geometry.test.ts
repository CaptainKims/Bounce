import { describe, expect, it } from "vitest";
import {
  centerFixturesAtOrigin,
  compoundFixtureCentroid,
  polygonArea,
  polygonCentroid,
  totalFixtureArea,
  uniformFixtureDensity,
} from "../src/physics/geometry/polygon-geometry";

/** Uncentered L-shape pieces in local space (two rectangles). */
export function lShapeFixturesUncentered() {
  return [
    {
      localVertices: [
        { x: -20, y: -20 },
        { x: 20, y: -20 },
        { x: 20, y: -10 },
        { x: -20, y: -10 },
      ],
    },
    {
      localVertices: [
        { x: -20, y: -10 },
        { x: -10, y: -10 },
        { x: -10, y: 20 },
        { x: -20, y: 20 },
      ],
    },
  ];
}

describe("polygon geometry", () => {
  it("computes rectangle area and centroid", () => {
    const square = [
      { x: -10, y: -10 },
      { x: 10, y: -10 },
      { x: 10, y: 10 },
      { x: -10, y: 10 },
    ];

    expect(polygonArea(square)).toBeCloseTo(400, 3);
    expect(polygonCentroid(square)).toEqual({ x: 0, y: 0 });
  });

  it("sums compound fixture area for an L-shape", () => {
    const fixtures = lShapeFixturesUncentered();
    expect(totalFixtureArea(fixtures)).toBeCloseTo(700, 3);
  });

  it("centers compound fixtures at the local origin", () => {
    const fixtures = lShapeFixturesUncentered();
    const centered = centerFixturesAtOrigin(fixtures);
    const centroid = compoundFixtureCentroid(centered);

    expect(centroid.x).toBeCloseTo(0, 3);
    expect(centroid.y).toBeCloseTo(0, 3);
  });

  it("derives uniform density from total fixture area", () => {
    const fixtures = lShapeFixturesUncentered();
    expect(uniformFixtureDensity(7, fixtures)).toBeCloseTo(7 / 700, 6);
  });
});
