/**
 * Shape adapters for converting Figma nodes to physics body definitions.
 * Implementations will be added in Phase 3.
 */
export type SupportedFigmaShapeType = "RECTANGLE" | "ELLIPSE";

export interface FigmaShapeDescriptor {
  figmaNodeId: string;
  shapeType: SupportedFigmaShapeType;
  width: number;
  height: number;
}
