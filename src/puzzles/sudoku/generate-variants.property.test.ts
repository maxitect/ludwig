import { expect } from "vitest";
import { generatorProperty } from "../_shared/generate/property";
import { classicUnits, gridFromGivens, variantFor } from "./engine";
import { sudokuKillerGenerators, sudokuXvGenerators } from "./generate-variants";
import { gradeSudoku } from "./grade";
import { verifySudoku } from "./verify";

const generators = {
  "sudoku-killer": sudokuKillerGenerators,
  "sudoku-xv": sudokuXvGenerators,
};

generatorProperty(
  ["sudoku-killer", "sudoku-xv"] as const,
  2,
  (name, seed, difficulty) => {
    const { content } = generators[name][1](seed, difficulty);
    verifySudoku(content);
    expect(
      gradeSudoku(
        gridFromGivens(content.givens),
        5,
        classicUnits,
        variantFor({ cages: content.cages, xv: content.xv }),
      )?.difficulty,
    ).toBe(difficulty);
  },
);
