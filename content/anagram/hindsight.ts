import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "hindsight",
  title: "After the Fact",
  difficulty: 3,
  publishedAt: new Date("2026-12-01T00:00:00Z"),
  hidden: { place: "right-top" },
} satisfies ContentMeta;

export const content = {
  answer: "hindsight",
  definitionHint: "Seeing clearly what went before, when it is too late.",
  scrambleSeed: 2612,
} satisfies Content;
