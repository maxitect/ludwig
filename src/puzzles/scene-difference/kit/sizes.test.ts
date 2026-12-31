import { describe, expect, it } from "vitest";
import { measureKit } from "./measure";
import { isInKit, SIZES } from "./sizes";

describe("the kit's sizes", () => {
  it("are what the pieces' drawings measure, every variant and state", () => {
    expect(measureKit()).toEqual(SIZES);
  });

  it("name every piece, variant and state a plan may use, and no other", () => {
    expect(isInKit("candle", "ivory", "rest")).toBe(true);
    expect(isInKit("candle", "ivory", "burnt")).toBe(true);
    expect(isInKit("candle", "short", "rest")).toBe(false);
    expect(isInKit("candle", "ivory", "crooked")).toBe(false);
    expect(isInKit("toString", "tall", "rest")).toBe(false);
  });
});
