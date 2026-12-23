import type { ContentMeta } from "../../scripts/content-files";
import { secondCasePublishedAt } from "../../src/config/second-case";
import type { Content } from "../../src/puzzles/anagram/schema";

export const meta = {
  slug: "exhibit-1",
  title: "Exhibit 1",
  difficulty: 1,
  publishedAt: secondCasePublishedAt(),
  hidden: { place: "right-bottom" },
} satisfies ContentMeta;

export const content = {
  answer: "winding key",
  definitionHint: "Brass, one. Without it the planets stand still.",
  scrambleSeed: 2151503,
} satisfies Content;
