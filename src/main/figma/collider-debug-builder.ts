import { fixtureVerticesToFrameSpace } from "../../physics/geometry/fixture-frame-space";
import type { BodyDefinition } from "../../physics/simulation/body-definition";
import type { ColliderDebugOverlayEntry } from "./collider-debug-overlay";

export function colliderDebugEntriesFromDefinitions(
  definitions: readonly BodyDefinition[],
): ColliderDebugOverlayEntry[] {
  return definitions
    .filter(
      (definition) =>
        definition.shape === "polygon" &&
        definition.fixtures &&
        definition.fixtures.length > 0,
    )
    .map((definition) => ({
      bodyId: definition.bodyId,
      figmaNodeId: definition.figmaNodeId,
      rings: fixtureVerticesToFrameSpace(
        definition.fixtures!,
        { x: definition.centerX, y: definition.centerY },
        definition.rotationDegrees,
      ),
    }));
}
