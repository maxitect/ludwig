import { describe, expect, it } from "vitest";
import { trailCardState } from "./trail-card-state";

describe("trailCardState", () => {
  it("is a teaser with the start date before step 1", () => {
    expect(trailCardState(0, "2026-12-25")).toEqual({
      open: false,
      line: "The first clue opens on 19 December.",
    });
  });

  it("counts the open steps", () => {
    expect(trailCardState(1, "2026-12-25")).toEqual({
      open: true,
      line: "1 of 7 step is open today.",
    });
    expect(trailCardState(3, "2026-12-25").line).toBe(
      "3 of 7 steps are open today.",
    );
  });

  it("moves with the air date", () => {
    expect(trailCardState(0, "2026-12-26").line).toBe(
      "The first clue opens on 20 December.",
    );
  });
});
