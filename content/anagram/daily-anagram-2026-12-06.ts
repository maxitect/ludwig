import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "daily-anagram-2026-12-06",
  title: "Witching Hour",
  difficulty: 4,
  daily: "2026-12-06",
} satisfies ContentMeta;

export const content = {
  answer: "midnight",
  definitionHint: "The stroke of twelve at the end of the day.",
  scrambleSeed: 2102,
} satisfies Content;
