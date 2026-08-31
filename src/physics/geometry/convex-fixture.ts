import type { Vector2 } from "../coordinates/types";

/** One convex collider piece in body-local space (relative to centerX/centerY). */
export interface ConvexFixture {
  localVertices: Vector2[];
}

export const MAX_CONVEX_FIXTURE_VERTICES = 12;

export const MAX_FIXTURES_PER_BODY = 8;
