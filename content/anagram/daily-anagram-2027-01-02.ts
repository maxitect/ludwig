import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2027-01-02",
  title: "Clockwork Servant",
  difficulty: 1,
  daily: "2027-01-02",
} satisfies ContentMeta;

export const content = {
  answer: "robot",
  definitionHint: "A machine built to work like a person.",
  scrambleSeed: 2129,
} satisfies Content;
