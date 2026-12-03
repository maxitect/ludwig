import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-07-30",
  title: "Morning Edition",
  difficulty: 5,
  daily: "2027-07-30",
} satisfies ContentMeta;

export const content = {
  answer: "newspaper",
  definitionHint: "Printed daily with headlines and a crossword.",
  scrambleSeed: 2338,
} satisfies Content;
