import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-01-01",
  title: "Daily 2027-01-01",
  difficulty: 5,
  daily: "2027-01-01",
} satisfies ContentMeta;

export const content = {
  answer: "wheelbarrow",
  definitionHint: "A single-tyred cart for hauling soil and plants.",
  scrambleSeed: 2128,
} satisfies Content;
