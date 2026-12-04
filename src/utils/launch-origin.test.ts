import { describe, expect, it } from "vitest";
import { backTarget, CASE_FILE_PATH } from "./launch-origin";

const names = { sudoku: "Sudoku", "word-search": "The Fob-Off" };

describe("backTarget", () => {
  it("labels a hub by its name", () => {
    expect(backTarget("/this-week", "sudoku", "Sudoku", names)).toEqual({
      href: "/this-week",
      label: "Back to This Week",
    });
  });

  it("labels another type's page by that type's name", () => {
    expect(backTarget("/puzzles/word-search", "sudoku", "Sudoku", names)).toEqual({
      href: "/puzzles/word-search",
      label: "Back to The Fob-Off",
    });
  });

  it("falls back to the puzzle's own type page for no origin or an unknown type", () => {
    const own = { href: "/puzzles/sudoku", label: "Back to Sudoku" };
    expect(backTarget(null, "sudoku", "Sudoku", names)).toEqual(own);
    expect(backTarget("/puzzles/not-a-type", "sudoku", "Sudoku", names)).toEqual(own);
  });

  it("sends a trail step back to the case file", () => {
    expect(backTarget(CASE_FILE_PATH, "sudoku", "Sudoku", names)).toEqual({
      href: "/snowed-in",
      label: "Back to the case file",
    });
  });

  it("never links a crafted origin that names an object property", () => {
    const own = { href: "/puzzles/sudoku", label: "Back to Sudoku" };
    expect(backTarget("toString", "sudoku", "Sudoku", names)).toEqual(own);
    expect(backTarget("/puzzles/constructor", "sudoku", "Sudoku", names)).toEqual(own);
  });
});
