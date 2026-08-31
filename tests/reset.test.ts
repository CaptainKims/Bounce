import { describe, expect, it } from "vitest";
import { BAKED_MOTION_FIELDS } from "../src/bake/bake-manifest";

describe("physics motion cleanup", () => {
  it("targets translation and rotation fields", () => {
    expect(BAKED_MOTION_FIELDS).toEqual([
      "TRANSLATION_X",
      "TRANSLATION_Y",
      "ROTATION",
    ]);
  });
});

describe("executeReset", () => {
  it("is exported from reset-service", async () => {
    const module = await import("../src/main/bake/reset-service");
    expect(typeof module.executeReset).toBe("function");
  });
});
