import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-01-11",
  title: "High Tide",
  difficulty: 5,
  daily: "2027-01-11",
} satisfies ContentMeta;

export const content = {
  answer: "sandcastle",
  definitionHint: "A tower of wet grains, soon washed away by the tide.",
  scrambleSeed: 2138,
} satisfies Content;
