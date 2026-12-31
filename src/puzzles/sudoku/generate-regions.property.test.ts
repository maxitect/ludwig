import { expect } from "vitest";
import { generatorProperty } from "../_shared/generate/property";
import { gridFromGivens, unitsFor } from "./engine";
import { sudokuJigsawGenerators, sudokuRainbowGenerators } from "./generate-regions";
import { gradeSudoku } from "./grade";
import { verifySudoku } from "./verify";

const generators = {
  "sudoku-jigsaw": sudokuJigsawGenerators,
  "sudoku-rainbow": sudokuRainbowGenerators,
};

generatorProperty(
  ["sudoku-jigsaw", "sudoku-rainbow"] as const,
  4,
  (name, seed, difficulty) => {
    const { content } = generators[name][1](seed, difficulty);
    verifySudoku(content);
    expect(
      gradeSudoku(gridFromGivens(content.givens), 5, unitsFor(content.regions))
        ?.difficulty,
    ).toBe(difficulty);
  },
);
