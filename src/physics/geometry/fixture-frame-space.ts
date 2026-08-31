import { rotateVectorClockwiseDegrees } from "../coordinates/collider-geometry";
import type { Vector2 } from "../coordinates/types";
import type { ConvexFixture } from "./convex-fixture";

/** Maps body-local fixture vertices into frame-local space. */
export function fixtureVerticesToFrameSpace(
  fixtures: readonly ConvexFixture[],
  center: Vector2,
  rotationDegrees: number,
): Vector2[][] {
  return fixtures.map((fixture) =>
    fixture.localVertices.map((vertex) => {
      const rotated = rotateVectorClockwiseDegrees(vertex, rotationDegrees);
      return {
        x: center.x + rotated.x,
        y: center.y + rotated.y,
      };
    }),
  );
}

export function ringToClosedPathData(ring: readonly Vector2[]): string {
  if (ring.length === 0) {
    return "";
  }

  const [first, ...rest] = ring;
  const segments = rest.map((point) => `L ${point.x} ${point.y}`).join(" ");
  return `M ${first!.x} ${first!.y} ${segments} Z`;
}
