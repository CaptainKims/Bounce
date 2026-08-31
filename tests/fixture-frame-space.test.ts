import { describe, expect, it } from "vitest";
import {
  fixtureVerticesToFrameSpace,
  ringToClosedPathData,
} from "../src/physics/geometry/fixture-frame-space";

describe("fixture frame space", () => {
  it("translates body-local fixtures to frame space", () => {
    const rings = fixtureVerticesToFrameSpace(
      [
        {
          localVertices: [
            { x: -10, y: -5 },
            { x: 10, y: -5 },
            { x: 10, y: 5 },
            { x: -10, y: 5 },
          ],
        },
      ],
      { x: 100, y: 200 },
      0,
    );

    expect(rings[0]![0]).toEqual({ x: 90, y: 195 });
    expect(rings[0]![2]).toEqual({ x: 110, y: 205 });
  });

  it("builds closed SVG path data for debug overlays", () => {
    const data = ringToClosedPathData([
      { x: 0, y: 0 },
      { x: 40, y: 0 },
      { x: 40, y: 10 },
    ]);

    expect(data).toBe("M 0 0 L 40 0 L 40 10 Z");
  });
});
