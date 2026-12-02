import { describe, expect, it } from "vitest";
import { difficulties } from "../_shared/generate/pipeline";
import { regenerate } from "../generators";
import { readCommonWordsFile, readDictionaryFile } from "./dictionary";
import {
  ladderGraphs,
  ladderShape,
  shortestSteps,
  wordLadderGenerators,
} from "./generate";
import { contentSchema } from "./schema";
import { verifyWordLadder } from "./verify";

const common = new Set(readCommonWordsFile());
const SEEDS = Array.from({ length: 12 }, (_, i) => `sample-${i}`);

describe("word ladder generator", () => {
  it("draws common words from the dictionary, 3 to 6 letters", () => {
    const dictionary = new Set(readDictionaryFile());
    for (const word of common) {
      expect(dictionary.has(word)).toBe(true);
      expect(word).toMatch(/^[a-z]{3,6}$/);
    }
  });

  it("is deterministic for a seed, version and difficulty", () => {
    for (const difficulty of difficulties) {
      const first = wordLadderGenerators[1]("same", difficulty);
      expect(wordLadderGenerators[1]("same", difficulty)).toEqual(first);
      expect(
        regenerate({ generator: "word-ladder", version: 1, seed: "same" }, difficulty),
      ).toEqual(first);
    }
    expect(wordLadderGenerators[1]("same", 3).content).not.toEqual(
      wordLadderGenerators[1]("other", 3).content,
    );
  });

  it("throws on an unknown version", () => {
    expect(() =>
      regenerate({ generator: "word-ladder", version: 2, seed: "same" }, 3),
    ).toThrow(/version/);
  });

  it.each(difficulties)(
    "difficulty %i: valid, common words only, and no shorter ladder in the dictionary",
    (difficulty) => {
      const { lengths, steps } = ladderShape[difficulty];
      for (const seed of SEEDS) {
        const { content } = wordLadderGenerators[1](seed, difficulty);
        expect(contentSchema.safeParse(content).success).toBe(true);
        verifyWordLadder(content);
        const ladder = [content.startWord, ...content.rungs, content.endWord];
        for (const word of ladder) expect(common.has(word)).toBe(true);
        expect(lengths).toContain(content.startWord.length);
        const { full, common: commonGraph } = ladderGraphs(content.startWord.length);
        const stepCount = content.rungs.length + 1;
        expect(stepCount).toBeGreaterThanOrEqual(steps[0]);
        expect(stepCount).toBeLessThanOrEqual(steps[1]);
        expect(shortestSteps(full, content.startWord, content.endWord)).toBe(stepCount);
        expect(shortestSteps(commonGraph, content.startWord, content.endWord)).toBe(stepCount);
      }
    },
  );
});
