import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2026-12-28",
  title: "Daily cipher, 28 December",
  difficulty: 1,
  daily: "2026-12-28",
} satisfies ContentMeta;

export const content = {
  plaintext: "the man who says he saw nothing usually saw the clock.",
  shift: 22,
} satisfies Content;
