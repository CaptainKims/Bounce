import { describe, expect, it } from "vitest";
import { createPhysicsBody, figmaTypeToShape } from "../src/physics/model/body-factory";

describe("figmaTypeToShape", () => {
  it("maps supported Figma types to physics shapes", () => {
    expect(figmaTypeToShape("RECTANGLE")).toBe("rectangle");
    expect(figmaTypeToShape("ELLIPSE")).toBe("circle");
    expect(figmaTypeToShape("POLYGON")).toBe("polygon");
    expect(figmaTypeToShape("STAR")).toBe("polygon");
    expect(figmaTypeToShape("VECTOR")).toBe("polygon");
    expect(figmaTypeToShape("BOOLEAN_OPERATION")).toBe("polygon");
    expect(figmaTypeToShape("LINE")).toBe("polygon");
  });

  it("returns null for unsupported types", () => {
    expect(figmaTypeToShape("TEXT")).toBeNull();
    expect(figmaTypeToShape("TEXT")).toBeNull();
  });
});

describe("createPhysicsBody", () => {
  it("stores figmaType for polygon, star, vector, and boolean nodes", () => {
    const polygon = createPhysicsBody("node-1", "POLYGON", "dynamic");
    const star = createPhysicsBody("node-2", "STAR", "static");
    const vector = createPhysicsBody("node-3", "VECTOR", "dynamic");
    const booleanOp = createPhysicsBody("node-4", "BOOLEAN_OPERATION", "static");
    const line = createPhysicsBody("node-5", "LINE", "dynamic");

    expect(polygon?.shape).toBe("polygon");
    expect(polygon?.figmaType).toBe("POLYGON");
    expect(star?.shape).toBe("polygon");
    expect(star?.figmaType).toBe("STAR");
    expect(vector?.shape).toBe("polygon");
    expect(vector?.figmaType).toBe("VECTOR");
    expect(booleanOp?.shape).toBe("polygon");
    expect(booleanOp?.figmaType).toBe("BOOLEAN_OPERATION");
    expect(line?.shape).toBe("polygon");
    expect(line?.figmaType).toBe("LINE");
  });
});
