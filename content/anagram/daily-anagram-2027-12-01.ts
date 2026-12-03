import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-12-01",
  title: "Rolled Up",
  difficulty: 4,
  daily: "2027-12-01",
} satisfies ContentMeta;

export const content = {
  answer: "hedgehog",
  definitionHint: "A prickly garden visitor that rolls into a ball.",
  scrambleSeed: 2462,
} satisfies Content;
