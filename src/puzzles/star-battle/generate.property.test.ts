import { expect } from "vitest";
import { generatorProperty } from "../_shared/generate/property";
import { starBattleGenerators } from "./generate";
import { solveStarBattle } from "./grade";
import { verifyStarBattle } from "./verify";

generatorProperty(
  ["star battle"] as const,
  3,
  (_, seed, difficulty) => {
    const { content } = starBattleGenerators[1](seed, difficulty);
    verifyStarBattle(content);
    expect(solveStarBattle(content)?.grade.difficulty).toBe(difficulty);
  },
);
