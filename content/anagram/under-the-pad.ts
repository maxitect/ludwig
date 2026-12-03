import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "under-the-pad",
  title: "Under the Pad",
  difficulty: 2,
  publishedAt: new Date("2026-12-01T00:00:00Z"),
  hidden: { place: "under-pad" },
} satisfies ContentMeta;

export const content = {
  answer: "keyhole",
  definitionHint: "You look through it, or you fit something into it.",
  scrambleSeed: 4207,
} satisfies Content;
