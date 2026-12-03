import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-01-23",
  title: "Daily 2027-01-23",
  difficulty: 2,
  daily: "2027-01-23",
} satisfies ContentMeta;

export const content = {
  answer: "tennis",
  definitionHint: "A game of rackets and a net.",
  scrambleSeed: 2150,
} satisfies Content;
