import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { gridStandardProblems } from "../../src/puzzles/crossword/verify";
import {
  cluesOf,
  entriesOf,
  fillMini,
  formatMiniFile,
  parseClues,
  parseWordList,
} from "./fill-crossword";

const words = parseWordList(readFileSync("content/crossword-words.txt", "utf8"));
const listed = new Set(words.map(({ word }) => word));
const SEEDS = [11, 12];
const SLOW = 180_000;

describe("fillMini", () => {
  it(
    "gives the same grid for the same seed and a Mini that meets the standard",
    () => {
      for (const seed of SEEDS) {
        const first = fillMini(seed, words);
        expect(fillMini(seed, words)).toEqual(first);
        expect(
          gridStandardProblems({
            style: "mini",
            rows: 11,
            cols: 11,
            cells: first,
            clues: cluesOf(first),
          }),
        ).toEqual([]);
        const answers = entriesOf(first).map(({ answer }) => answer);
        for (const answer of answers) expect(listed.has(answer)).toBe(true);
        const prefixed = answers.filter((answer, i) =>
          answers.some((other, j) => i !== j && other.startsWith(answer)),
        );
        expect(prefixed).toEqual([]);
      }
      expect(fillMini(SEEDS[0], words)).not.toEqual(fillMini(SEEDS[1], words));
    },
    SLOW,
  );

  it(
    "keeps every word it is told to avoid out of the grid",
    () => {
      const first = entriesOf(fillMini(SEEDS[0], words)).map(({ answer }) => answer);
      const avoid = new Set(first);
      const second = entriesOf(fillMini(SEEDS[0], words, avoid)).map(({ answer }) => answer);
      expect(second.filter((answer) => avoid.has(answer))).toEqual([]);
    },
    SLOW,
  );
});

describe("clue files", () => {
  it("reads ANSWER: clue lines and puts each clue on its entry", () => {
    const clues = parseClues("# note\nCRANE: A tall wading bird\nAsh: Fire remains\n");
    expect(clues.get("CRANE")).toBe("A tall wading bird");
    expect(clues.get("ASH")).toBe("Fire remains");
  });

  it("writes a content file with the daily date and the clue text", () => {
    const cells = [
      { row: 0, col: 0, letter: "A" },
      { row: 0, col: 1, letter: "T" },
      { row: 0, col: 2, letter: "E" },
    ];
    const file = formatMiniFile({
      slug: "x",
      title: "X",
      difficulty: 1,
      daily: "2027-01-04",
      cells,
      clues: new Map([["ATE", "Had dinner"]]),
    });
    expect(file).toContain('daily: "2027-01-04"');
    expect(file).toContain('clueText: "Had dinner"');
  });
});
