import { describe, expect, it } from "vitest";
import { difficulties } from "../_shared/generate/pipeline";
import { sliceFileCount } from "../_shared/generate/property";
import { regenerate } from "../generators";
import { gearTrainGenerators } from "./generate";
import { GEAR_TRAIN_SLICES } from "./generate.property";
import { contentSchema } from "./schema";

describe("gear train generator", () => {
  it("is deterministic for a seed, version and difficulty", () => {
    const first = gearTrainGenerators[1]("same", 3);
    expect(gearTrainGenerators[1]("same", 3)).toEqual(first);
    expect(gearTrainGenerators[1]("other", 3).content).not.toEqual(
      first.content,
    );
    expect(
      regenerate({ generator: "gear-train", version: 1, seed: "same" }, 3),
    ).toEqual(first);
  });

  it("throws on an unknown version", () => {
    expect(Object.hasOwn(gearTrainGenerators, 2)).toBe(false);
    expect(() =>
      regenerate({ generator: "gear-train", version: 2, seed: "same" }, 3),
    ).toThrow(/version/);
  });

  it("fits the content schema and needs more cogs as difficulty rises", () => {
    const cogs = difficulties.map((difficulty) => {
      let total = 0;
      for (let index = 0; index < 10; index++) {
        const { content } = gearTrainGenerators[1](`shape-${index}`, difficulty);
        expect(contentSchema.safeParse(content).success).toBe(true);
        total += content.solution.length;
      }
      return total / 10;
    });
    expect(cogs).toEqual([...cogs].sort((a, b) => a - b));
    expect(cogs[0]).toBeLessThan(cogs[4]);
  });

  it("rarely repeats a board within a difficulty", () => {
    for (const difficulty of difficulties) {
      const boards = Array.from({ length: 100 }, (_, index) =>
        JSON.stringify(
          gearTrainGenerators[1](`variety-${index}`, difficulty).content,
        ),
      );
      expect(new Set(boards).size).toBeGreaterThanOrEqual(85);
    }
  });
});

describe("gear train property", () => {
  it("has a test file for every slice", () => {
    expect(sliceFileCount(import.meta.dirname, "generate")).toBe(
      GEAR_TRAIN_SLICES,
    );
  });
});
