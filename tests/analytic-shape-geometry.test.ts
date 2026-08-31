import { describe, expect, it } from "vitest";
import {
  decomposeStarOutlineToSpikeQuads,
  regularPolygonVerticesLocal,
  simplifyConvexRing,
  starOutlineVerticesLocal,
} from "../src/physics/geometry/analytic-shape-geometry";

describe("analytic shape geometry", () => {
  it("builds a regular triangle centered in the node box", () => {
    const width = 100;
    const height = 80;
    const pointCount = 3;
    const vertices = regularPolygonVerticesLocal(width, height, pointCount);

    expect(vertices).toHaveLength(pointCount);
    for (let i = 0; i < pointCount; i += 1) {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / pointCount;
      expect(vertices[i]!.x).toBeCloseTo(width / 2 + Math.cos(angle) * (width / 2), 3);
      expect(vertices[i]!.y).toBeCloseTo(height / 2 + Math.sin(angle) * (height / 2), 3);
    }
  });

  it("builds alternating outer and inner star points", () => {
    const outline = starOutlineVerticesLocal(100, 100, 5, 0.5);

    expect(outline).toHaveLength(10);
    expect(outline[0]).toEqual({ x: 50, y: 0 });
    expect(outline[1]!.x).toBeCloseTo(50 + 25 * Math.cos(-Math.PI / 2 + Math.PI / 5), 3);
    expect(outline[1]!.y).toBeCloseTo(50 + 25 * Math.sin(-Math.PI / 2 + Math.PI / 5), 3);
  });

  it("simplifies convex rings to the vertex budget", () => {
    const ring = regularPolygonVerticesLocal(100, 100, 12);
    const simplified = simplifyConvexRing(ring, 6);

    expect(simplified).toHaveLength(6);
  });

  it("decomposes a star outline into spike quads", () => {
    const outline = starOutlineVerticesLocal(100, 100, 3, 0.4);
    const fixtures = decomposeStarOutlineToSpikeQuads(outline);

    expect(fixtures).toHaveLength(3);
    for (const fixture of fixtures) {
      expect(fixture.localVertices).toHaveLength(4);
    }
  });

  it("rejects invalid star outlines", () => {
    expect(() =>
      decomposeStarOutlineToSpikeQuads([
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ]),
    ).toThrow(/even number of vertices/i);
  });
});
