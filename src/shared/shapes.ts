/** Node types supported for physics bodies in the MVP. */
export const SUPPORTED_SHAPE_TYPES = new Set<string>(["RECTANGLE", "ELLIPSE"]);

export function isSupportedShapeType(type: string): boolean {
  return SUPPORTED_SHAPE_TYPES.has(type);
}

export function getUnsupportedShapeReason(type: string): string {
  if (type === "GROUP") {
    return "Groups are not supported yet. Ungroup or use individual shapes.";
  }
  if (type === "FRAME" || type === "COMPONENT" || type === "INSTANCE") {
    return "Nested containers are not supported yet.";
  }
  if (type === "TEXT") {
    return "Text nodes are not supported yet.";
  }
  if (
    type === "VECTOR" ||
    type === "BOOLEAN_OPERATION" ||
    type === "STAR" ||
    type === "LINE" ||
    type === "POLYGON"
  ) {
    return "Vector shapes are not supported yet. Use rectangles or ellipses.";
  }
  return `Node type "${type}" is not supported yet.`;
}
