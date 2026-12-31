import { expect } from "vitest";
import { generatorProperty } from "../_shared/generate/property";
import { countSolutions, layoutOf } from "./engine";
import { circle9Generators } from "./generate";
import { solveCircle9 } from "./grade";
import { numbers } from "./verify";

generatorProperty(
  ["circle9"] as const,
  4,
  (_, seed, difficulty) => {
    const { content } = circle9Generators[1](seed, difficulty);
    const layout = layoutOf({ numbers: numbers(content) });
    expect(countSolutions(layout)).toBe(1);
    expect(solveCircle9(layout)?.grade.difficulty).toBe(difficulty);
  },
);
