import { expect } from "vitest";
import { generatorProperty } from "../_shared/generate/property";
import { solve } from "./engine";
import { gearTrainGenerators } from "./generate";
import { verifyGearTrain } from "./verify";

generatorProperty(
  ["gear-train"] as const,
  10,
  (_, seed, difficulty) => {
    const { content } = gearTrainGenerators[1](seed, difficulty);
    verifyGearTrain(content);
    const { solution, ...board } = content;
    expect(solve(board, 3)).toEqual([solution]);
  },
);
