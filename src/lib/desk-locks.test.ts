import { describe, expect, it } from "vitest";
import { type DeskLock, type DeskProgress, isUnlocked, lockMessage } from "./desk-locks";

const lock = (overrides: Partial<DeskLock> = {}): DeskLock => ({
  place: "right-top",
  fastening: "lock",
  hint: null,
  solveThreshold: null,
  puzzles: [],
  types: [],
  keys: [],
  ...overrides,
});

const progress = (solved: string[], unsolved: Record<string, number> = {}): DeskProgress => ({
  solved: new Set(solved),
  unsolvedByType: new Map(Object.entries(unsolved)),
});

describe("isUnlocked", () => {
  it("counts solves", () => {
    expect(isUnlocked(lock({ solveThreshold: 2 }), progress(["a"]))).toBe(false);
    expect(isUnlocked(lock({ solveThreshold: 2 }), progress(["a", "b"]))).toBe(true);
  });

  it("needs every named puzzle and every key solved", () => {
    const named = lock({ puzzles: [{ id: "a", title: "A" }], keys: [{ id: "k", title: "K" }] });
    expect(isUnlocked(named, progress(["a"]))).toBe(false);
    expect(isUnlocked(named, progress(["k"]))).toBe(false);
    expect(isUnlocked(named, progress(["a", "k"]))).toBe(true);
  });

  it("needs a named type complete: nothing listed of it left unsolved", () => {
    const typed = lock({ types: [{ key: "sudoku", name: "Sudoku" }] });
    expect(isUnlocked(typed, progress([], { sudoku: 3 }))).toBe(false);
    expect(isUnlocked(typed, progress([], { kakuro: 3 }))).toBe(true);
  });

  it("needs all of its conditions together", () => {
    const both = lock({ solveThreshold: 1, types: [{ key: "sudoku", name: "Sudoku" }] });
    expect(isUnlocked(both, progress(["a"], { sudoku: 1 }))).toBe(false);
    expect(isUnlocked(both, progress([], {}))).toBe(false);
    expect(isUnlocked(both, progress(["a"], {}))).toBe(true);
  });
});

describe("lockMessage", () => {
  it("gives the content's hint when there is one", () => {
    expect(lockMessage(lock({ hint: "Look under the pad.", solveThreshold: 3 }), progress([]))).toBe("Look under the pad.");
  });

  it("otherwise says what opens it, with the player's count", () => {
    expect(lockMessage(lock({ solveThreshold: 20 }), progress(["a", "b"]))).toBe("Opens with 20 solves (you have 2).");
    expect(
      lockMessage(
        lock({
          puzzles: [
            { id: "a", title: "Lamp Oil" },
            { id: "b", title: "Bar Tab" },
          ],
          types: [{ key: "sudoku", name: "Sudoku" }],
          keys: [{ id: "k", title: "K" }],
        }),
        progress([]),
      ),
    ).toBe("Opens with solving Lamp Oil and Bar Tab, every Sudoku puzzle solved and a key hidden on the desk.");
  });
});

describe("lockMessage", () => {
  it("says a jam is caught when its content gives no hint, and never names a key", () => {
    const jam = lock({ place: "right-bottom", fastening: "jam", keys: [{ id: "k", title: "K" }] });
    expect(lockMessage(jam, progress([]))).toBe("Something is caught behind it.");
    expect(lockMessage({ ...jam, hint: "It catches." }, progress([]))).toBe("It catches.");
  });
});
