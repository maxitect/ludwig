import { describe, expect, it } from "vitest";
import { sameState } from "./same-state";

describe("sameState", () => {
  it("ignores the order of rows and keys, and a missing field", () => {
    expect(
      sameState(
        { cells: [{ row: 0, col: 1 }, { row: 2, col: 3 }], note: undefined },
        { cells: [{ col: 3, row: 2 }, { col: 1, row: 0 }] },
      ),
    ).toBe(true);
  });

  it("tells different values apart", () => {
    expect(sameState({ cells: [{ row: 0 }] }, { cells: [{ row: 1 }] })).toBe(false);
    expect(sameState({ answer: "a" }, { answer: null })).toBe(false);
    expect(sameState({ answer: "1" }, { answer: 1 })).toBe(false);
  });
});
