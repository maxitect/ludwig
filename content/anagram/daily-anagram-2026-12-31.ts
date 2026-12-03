import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2026-12-31",
  title: "Daily 2026-12-31",
  difficulty: 4,
  daily: "2026-12-31",
} satisfies ContentMeta;

export const content = {
  answer: "tomorrow",
  definitionHint: "The day after today.",
  scrambleSeed: 2127,
} satisfies Content;
