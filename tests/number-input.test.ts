import { describe, expect, it } from "vitest";
import {
  formatNumberForInput,
  parseDecimalInput,
} from "../src/ui/utils/number-input";

describe("parseDecimalInput", () => {
  it("accepts dot and comma decimals", () => {
    expect(parseDecimalInput("1.5")).toBe(1.5);
    expect(parseDecimalInput("1,5")).toBe(1.5);
    expect(parseDecimalInput("-0,25")).toBe(-0.25);
  });

  it("returns null for empty or incomplete input", () => {
    expect(parseDecimalInput("")).toBeNull();
    expect(parseDecimalInput("  ")).toBeNull();
    expect(parseDecimalInput("-")).toBeNull();
    expect(parseDecimalInput(".")).toBeNull();
  });

  it("returns null for invalid numbers", () => {
    expect(parseDecimalInput("abc")).toBeNull();
  });
});

describe("formatNumberForInput", () => {
  it("stringifies finite numbers", () => {
    expect(formatNumberForInput(2)).toBe("2");
    expect(formatNumberForInput(0.5)).toBe("0.5");
  });
});
