import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-02-03",
  title: "End of the Line",
  difficulty: 3,
  daily: "2027-02-03",
} satisfies ContentMeta;

export const content = {
  answer: "station",
  definitionHint: "Where trains stop to take on passengers.",
  scrambleSeed: 2161,
} satisfies Content;
