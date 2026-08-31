import { describe, expect, it } from "vitest";
import {
  flattenPathToSubpaths,
  parseSvgPath,
} from "../src/physics/geometry/svg-path-parser";

describe("svg path parser", () => {
  it("parses move/line/close rectangles", () => {
    const commands = parseSvgPath("M 0 0 L 100 0 L 100 80 L 0 80 Z");
    expect(commands).toEqual([
      { type: "M", x: 0, y: 0 },
      { type: "L", x: 100, y: 0 },
      { type: "L", x: 100, y: 80 },
      { type: "L", x: 0, y: 80 },
      { type: "Z" },
    ]);
  });

  it("flattens a closed rectangle subpath", () => {
    const subpaths = flattenPathToSubpaths(parseSvgPath("M 0 0 L 40 0 L 40 30 L 0 30 Z"));
    expect(subpaths).toHaveLength(1);
    expect(subpaths[0]![0]).toEqual({ x: 0, y: 0 });
    expect(subpaths[0]![subpaths[0]!.length - 1]).toEqual({ x: 0, y: 0 });
  });

  it("flattens cubic curves into line segments", () => {
    const subpaths = flattenPathToSubpaths(
      parseSvgPath("M 0 0 C 0 40 40 40 40 0 L 40 0 Z"),
      1,
    );
    expect(subpaths[0]!.length).toBeGreaterThan(4);
  });
});
