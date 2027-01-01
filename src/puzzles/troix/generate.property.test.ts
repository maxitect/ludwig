import { expect } from "vitest";
import { generatorProperty } from "../_shared/generate/property";
import { solve, toSolution } from "./engine";
import { troixGenerators } from "./generate";
import { solveTroix } from "./grade";
import { verifyTroix } from "./verify";

generatorProperty(
  ["troix"] as const,
  10,
  (_, seed, difficulty) => {
    const { content } = troixGenerators[1](seed, difficulty);
    verifyTroix(content);
    const solved = solveTroix(content);
    expect(solved?.grade.difficulty).toBe(difficulty);
    expect(solved && toSolution(content.size, solved.grid)).toEqual(
      solve(content),
    );
  },
);
