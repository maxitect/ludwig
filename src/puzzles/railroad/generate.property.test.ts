import { expect } from "vitest";
import { generatorProperty } from "../_shared/generate/property";
import { countSolutions, solve } from "./engine";
import { railroadGenerators } from "./generate";
import { solveRailroad } from "./grade";
import type { Placed } from "./schema";
import { verifyRailroad } from "./verify";

generatorProperty(
  ["railroad"] as const,
  4,
  (_, seed, difficulty) => {
    const { content } = railroadGenerators[1](seed, difficulty);
    verifyRailroad(content);
    expect(countSolutions(content)).toBe(1);
    const graded = solveRailroad(content);
    expect(graded?.grade.difficulty).toBe(difficulty);
    const key = ({ row, col, piece }: Placed) => `${row},${col},${piece}`;
    expect(new Set(graded?.pieces.map(key))).toEqual(
      new Set(solve(content)?.map(key)),
    );
  },
);
