import { describe, expect, it } from "vitest";
import {
  getUnsupportedShapeReason,
  isSupportedShapeType,
} from "../src/shared/shapes";

describe("isSupportedShapeType", () => {
  it("supports rectangles, ellipses, polygons, stars, vectors, and booleans", () => {
    expect(isSupportedShapeType("RECTANGLE")).toBe(true);
    expect(isSupportedShapeType("ELLIPSE")).toBe(true);
    expect(isSupportedShapeType("POLYGON")).toBe(true);
    expect(isSupportedShapeType("STAR")).toBe(true);
    expect(isSupportedShapeType("VECTOR")).toBe(true);
    expect(isSupportedShapeType("BOOLEAN_OPERATION")).toBe(true);
  });

  it("does not support other node types", () => {
    expect(isSupportedShapeType("TEXT")).toBe(false);
    expect(isSupportedShapeType("FRAME")).toBe(false);
    expect(isSupportedShapeType("GROUP")).toBe(false);
  });
});

describe("getUnsupportedShapeReason", () => {
  it("returns helpful messages for common types", () => {
    expect(getUnsupportedShapeReason("GROUP")).toContain("Ungroup");
    expect(getUnsupportedShapeReason("TEXT")).toContain("Text");
    expect(getUnsupportedShapeReason("LINE")).toContain("Line");
  });
});
