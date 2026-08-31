import type { ChildObjectInfo } from "../../shared/types/selection";
import {
  getUnsupportedShapeReason,
  isSupportedShapeType,
} from "../../shared/shapes";
import { COLLIDER_DEBUG_LAYER_NAME } from "../figma/collider-debug-overlay";

export type InspectedChild = Omit<ChildObjectInfo, "assignment" | "body">;

function readDimensions(node: SceneNode): { width: number; height: number } {
  if ("width" in node && "height" in node) {
    return { width: node.width, height: node.height };
  }
  return { width: 0, height: 0 };
}

/**
 * Inspects direct children of a frame and classifies them for physics authoring.
 * Only immediate children are listed — nested objects inside groups/frames are not flattened.
 */
export function inspectDirectChildren(frame: FrameNode): InspectedChild[] {
  return frame.children
    .filter((child) => child.name !== COLLIDER_DEBUG_LAYER_NAME)
    .map((child): InspectedChild => {
      const supported = isSupportedShapeType(child.type);
      const { width, height } = readDimensions(child);

      return {
        id: child.id,
        name: child.name,
        figmaType: child.type,
        supported,
        unsupportedReason: supported
          ? undefined
          : getUnsupportedShapeReason(child.type),
        width,
        height,
      };
    });
}

export { isSupportedShapeType } from "../../shared/shapes";
