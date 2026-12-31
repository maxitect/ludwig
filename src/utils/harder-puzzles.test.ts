import { describe, expect, it } from "vitest";
import { harderPuzzleIds } from "./harder-puzzles";

const from = {
  payload: { mode: "last_move" as const, wholeHistory: false },
  difficulty: 4,
  trail: false,
  groupIds: ["a", "b"],
  solvedIds: new Set<string>(),
};

describe("the way into The Whole Story from a solve", () => {
  it("shows after a Last Move of difficulty 4 or 5, not 3", () => {
    expect(harderPuzzleIds(from)).toEqual(["a", "b"]);
    expect(harderPuzzleIds({ ...from, difficulty: 5 })).toEqual(["a", "b"]);
    expect(harderPuzzleIds({ ...from, difficulty: 3 })).toEqual([]);
  });

  it("does not show while the group is empty", () => {
    expect(harderPuzzleIds({ ...from, groupIds: [] })).toEqual([]);
  });

  it("lasts while the group has a puzzle not solved", () => {
    expect(harderPuzzleIds({ ...from, solvedIds: new Set(["a"]) })).toEqual(["b"]);
    expect(harderPuzzleIds({ ...from, solvedIds: new Set(["a", "b"]) })).toEqual([]);
  });

  it("never shows on a puzzle of the group, a trail step or another mode", () => {
    expect(
      harderPuzzleIds({ ...from, payload: { mode: "last_move", wholeHistory: true } }),
    ).toEqual([]);
    expect(harderPuzzleIds({ ...from, trail: true })).toEqual([]);
    expect(
      harderPuzzleIds({ ...from, payload: { mode: "unwind", wholeHistory: false } }),
    ).toEqual([]);
  });
});
