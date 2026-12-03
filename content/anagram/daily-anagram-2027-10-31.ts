import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-10-31",
  title: "Guy Fawkes",
  difficulty: 3,
  daily: "2027-10-31",
} satisfies ContentMeta;

export const content = {
  answer: "bonfire",
  definitionHint: "A big outdoor blaze lit on the fifth of November.",
  scrambleSeed: 2431,
} satisfies Content;
