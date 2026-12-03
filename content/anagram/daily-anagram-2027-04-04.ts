import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-04-04",
  title: "Ploughing Match",
  difficulty: 3,
  daily: "2027-04-04",
} satisfies ContentMeta;

export const content = {
  answer: "tractor",
  definitionHint: "A big farm vehicle that pulls the plough.",
  scrambleSeed: 2221,
} satisfies Content;
