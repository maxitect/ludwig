import { expect } from "vitest";
import { generatorProperty } from "../_shared/generate/property";
import { solve } from "./engine";
import { reflectionsGenerators } from "./generate";
import { solveReflections } from "./grade";
import { verifyReflections } from "./verify";

generatorProperty(
  ["reflections"] as const,
  2,
  (_, seed, difficulty) => {
    const { content } = reflectionsGenerators[1](seed, difficulty);
    verifyReflections(content);
    const solved = solveReflections(content);
    expect(solved?.grade?.difficulty).toBe(difficulty);
    expect(solved?.mirrors).toEqual(solve(content));
  },
);
