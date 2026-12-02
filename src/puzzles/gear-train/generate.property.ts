import { expect } from "vitest";
import { propertySlice } from "../_shared/generate/property";
import { solve } from "./engine";
import { gearTrainGenerators } from "./generate";
import { verifyGearTrain } from "./verify";

export const GEAR_TRAIN_SLICES = 2;

export function gearTrainProperty(slice: number) {
  propertySlice(
    ["gear-train"] as const,
    { seeds: 100, batch: 25, slices: GEAR_TRAIN_SLICES },
    slice,
    (_, seed, difficulty) => {
      const { content } = gearTrainGenerators[1](seed, difficulty);
      verifyGearTrain(content);
      const { solution, ...board } = content;
      expect(solve(board, 3)).toEqual([solution]);
    },
  );
}
