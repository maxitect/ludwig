import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "the-note-by-the-till",
  title: "The Note by the Till",
  difficulty: 2,
  publishedAt: new Date("2026-12-01T00:00:00Z"),
  hidden: { caseSlug: "the-pawnbrokers-window", casePosition: 1 },
} satisfies ContentMeta;

export const content = {
  plaintext: "leave the back door on the latch and the watch in the second tray",
  shift: 9,
} satisfies Content;
