import { expect } from "vitest";
import { generatorProperty } from "../_shared/generate/property";
import { layoutOf, solve } from "./engine";
import { norinoriGenerators } from "./generate";
import { solveNorinori } from "./grade";
import { regionCells, verifyNorinori } from "./verify";

generatorProperty(
  ["norinori"] as const,
  3,
  (_, seed, difficulty) => {
    const { content } = norinoriGenerators[1](seed, difficulty);
    verifyNorinori(content);
    const solved = solveNorinori(content);
    expect(solved?.grade?.difficulty).toBe(difficulty);
    expect(solved?.shaded).toEqual(
      solve(
        layoutOf({ ...content, regions: regionCells(content) }),
      )?.toSorted((a, b) => a - b),
    );
  },
);
