import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-06-04",
  title: "Border Check",
  difficulty: 4,
  daily: "2027-06-04",
} satisfies ContentMeta;

export const content = {
  answer: "passport",
  definitionHint: "It must be stamped before you cross the border.",
  scrambleSeed: 2282,
} satisfies Content;
