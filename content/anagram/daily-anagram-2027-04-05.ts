import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-04-05",
  title: "Due Monday",
  difficulty: 4,
  daily: "2027-04-05",
} satisfies ContentMeta;

export const content = {
  answer: "homework",
  definitionHint: "Lessons to finish after school.",
  scrambleSeed: 2222,
} satisfies Content;
