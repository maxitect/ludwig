import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-01-16",
  title: "Case Closed",
  difficulty: 5,
  daily: "2027-01-16",
} satisfies ContentMeta;

export const content = {
  answer: "detective",
  definitionHint: "One who follows clues to the culprit.",
  scrambleSeed: 2143,
} satisfies Content;
