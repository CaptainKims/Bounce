import { ringToClosedPathData } from "../../physics/geometry/fixture-frame-space";
import type { Vector2 } from "../../physics/coordinates/types";

/** Debug layer — filtered from body lists and cleared on reset/simulate. */
export const COLLIDER_DEBUG_LAYER_NAME = "__physics_collider_debug__";

const DEBUG_STROKE: SolidPaint = {
  type: "SOLID",
  color: { r: 0.95, g: 0.2, b: 0.2 },
  opacity: 0.85,
};

export interface ColliderDebugOverlayEntry {
  bodyId: string;
  figmaNodeId: string;
  rings: Vector2[][];
}

export function clearColliderDebugOverlay(frame: FrameNode): void {
  const existing = frame.findOne(
    (node) => node.name === COLLIDER_DEBUG_LAYER_NAME,
  ) as SceneNode | null;
  existing?.remove();
}

function createDebugVector(ring: readonly Vector2[]): VectorNode | null {
  const pathData = ringToClosedPathData(ring);
  if (!pathData) {
    return null;
  }

  const vector = figma.createVector();
  vector.vectorPaths = [
    {
      windingRule: "NONZERO",
      data: pathData,
    },
  ];
  vector.fills = [];
  vector.strokes = [DEBUG_STROKE];
  vector.strokeWeight = 1;
  return vector;
}

/** Draws compound fixture outlines in frame-local space (non-interactive, no groups). */
export function renderColliderDebugOverlay(
  frame: FrameNode,
  entries: readonly ColliderDebugOverlayEntry[],
): void {
  clearColliderDebugOverlay(frame);

  const drawable = entries.filter((entry) => entry.rings.length > 0);
  if (drawable.length === 0) {
    return;
  }

  const layer = figma.createFrame();
  layer.name = COLLIDER_DEBUG_LAYER_NAME;
  layer.x = 0;
  layer.y = 0;
  layer.resize(frame.width, frame.height);
  layer.clipsContent = false;
  layer.fills = [];
  layer.strokes = [];
  layer.locked = true;

  for (const entry of drawable) {
    for (const ring of entry.rings) {
      const vector = createDebugVector(ring);
      if (vector) {
        layer.appendChild(vector);
      }
    }
  }

  frame.appendChild(layer);
}
