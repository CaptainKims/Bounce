import { describe, expect, it } from "vitest";
import { createPhysicsBody, figmaTypeToShape } from "../src/physics/model/body-factory";

describe("figmaTypeToShape", () => {
  it("maps supported Figma types to physics shapes", () => {
    expect(figmaTypeToShape("RECTANGLE")).toBe("rectangle");
    expect(figmaTypeToShape("ELLIPSE")).toBe("circle");
    expect(figmaTypeToShape("POLYGON")).toBe("polygon");
    expect(figmaTypeToShape("STAR")).toBe("polygon");
  });

  it("returns null for unsupported types", () => {
    expect(figmaTypeToShape("VECTOR")).toBeNull();
    expect(figmaTypeToShape("TEXT")).toBeNull();
  });
});

describe("createPhysicsBody", () => {
  it("stores figmaType for polygon and star nodes", () => {
    const polygon = createPhysicsBody("node-1", "POLYGON", "dynamic");
    const star = createPhysicsBody("node-2", "STAR", "static");

    expect(polygon?.shape).toBe("polygon");
    expect(polygon?.figmaType).toBe("POLYGON");
    expect(star?.shape).toBe("polygon");
    expect(star?.figmaType).toBe("STAR");
  });
});
