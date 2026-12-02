import { describe, expect, it } from "vitest";
import { trailCardState } from "./trail-card-state";

describe("trailCardState", () => {
  it("is a teaser with the start date before step 1", () => {
    expect(trailCardState(0, "2026-12-10", "2026-12-25")).toEqual({
      kind: "coming",
      line: "The first clue opens on 19 December.",
    });
  });

  it("counts the open steps", () => {
    expect(trailCardState(1, "2026-12-19", "2026-12-25")).toMatchObject({
      kind: "open",
      line: "1 of 7 step is open today.",
    });
    expect(trailCardState(3, "2026-12-21", "2026-12-25")).toMatchObject({
      line: "3 of 7 steps are open today.",
    });
  });

  it("stays for 14 days after the air date, then goes", () => {
    expect(trailCardState(7, "2027-01-08", "2026-12-25").kind).toBe("open");
    expect(trailCardState(7, "2027-01-09", "2026-12-25").kind).toBe("gone");
  });

  it("moves with the air date", () => {
    expect(trailCardState(0, "2026-12-10", "2026-12-26")).toMatchObject({
      line: "The first clue opens on 20 December.",
    });
  });
});
