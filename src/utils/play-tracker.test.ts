import { describe, expect, it } from "vitest";
import { createPlayTracker } from "./play-tracker";

describe("createPlayTracker", () => {
  it("fires one start on the first edit and none after", () => {
    const tracker = createPlayTracker({ underway: false, solved: false });
    expect(tracker.edit()).toEqual(["puzzle_started"]);
    expect(tracker.edit()).toEqual([]);
  });

  it("fires nothing on an edit of a resumed attempt", () => {
    expect(createPlayTracker({ underway: true, solved: false }).edit()).toEqual([]);
    const late = createPlayTracker({ underway: false, solved: false });
    late.resume();
    expect(late.edit()).toEqual([]);
  });

  it("fires one solve, and re-checking adds none", () => {
    const tracker = createPlayTracker({ underway: true, solved: false });
    expect(tracker.solve()).toEqual(["puzzle_solved"]);
    expect(tracker.solve()).toEqual([]);
  });

  it("fires the start too when a puzzle is solved without an edit", () => {
    const tracker = createPlayTracker({ underway: false, solved: false });
    expect(tracker.solve()).toEqual(["puzzle_started", "puzzle_solved"]);
  });

  it("fires nothing for a puzzle that was already solved", () => {
    const tracker = createPlayTracker({ underway: false, solved: true });
    expect(tracker.edit()).toEqual([]);
    expect(tracker.solve()).toEqual([]);
  });
});
