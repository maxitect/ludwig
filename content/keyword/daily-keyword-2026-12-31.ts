import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/keyword/schema";

export const meta = {
  slug: "daily-keyword-2026-12-31",
  title: "Daily cipher, 31 December",
  difficulty: 3,
  daily: "2026-12-31",
} satisfies ContentMeta;

export const content = {
  plaintext: "a locked drawer is an invitation to ask who holds the other key.",
  keyword: "pocket",
} satisfies Content;
