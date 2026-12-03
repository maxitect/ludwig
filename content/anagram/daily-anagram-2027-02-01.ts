import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-02-01",
  title: "Favourite Relation",
  difficulty: 1,
  daily: "2027-02-01",
} satisfies ContentMeta;

export const content = {
  answer: "uncle",
  definitionHint: "Your parent's brother.",
  scrambleSeed: 2159,
} satisfies Content;
