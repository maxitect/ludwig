import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-11-30",
  title: "Daily cipher, 30 November",
  difficulty: 2,
  daily: "2027-11-30",
} satisfies ContentMeta;

export const content = {
  plaintext: "we know where he was at six; it is half past that troubles me.",
  shift: 16,
} satisfies Content;
