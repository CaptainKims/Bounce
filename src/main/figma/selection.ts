import type { FrameInfo, SelectionState } from "../../shared/types/selection";

type SelectionValidation =
  | { ok: false; state: SelectionState }
  | { ok: true; frame: FrameNode; info: FrameInfo };

/**
 * Validates the current Figma selection for physics authoring.
 *
 * Requirements for Phase 1:
 * - Exactly one node selected
 * - That node must be a FRAME
 *
 * Nested frames produce a warning state (valid with isTopLevel=false) so the
 * UI can inform the designer that Motion timelines work best on top-level frames.
 */
export function validateSelection(
  selection: readonly SceneNode[],
): SelectionValidation {
  if (selection.length === 0) {
    return { ok: false, state: { kind: "none" } };
  }

  if (selection.length > 1) {
    return {
      ok: false,
      state: {
        kind: "invalid",
        reason: "multiple",
        selectionCount: selection.length,
      },
    };
  }

  const node = selection[0];

  if (node.type !== "FRAME") {
    return {
      ok: false,
      state: {
        kind: "invalid",
        reason: "not-frame",
        selectionCount: 1,
      },
    };
  }

  const frame = node;
  const isTopLevel = frame.parent?.type === "PAGE";

  const info: FrameInfo = {
    id: frame.id,
    name: frame.name,
    width: frame.width,
    height: frame.height,
    isTopLevel,
    childCount: frame.children.length,
  };

  return { ok: true, frame, info };
}
