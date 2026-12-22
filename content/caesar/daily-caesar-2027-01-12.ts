import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-01-12",
  title: "Daily cipher, 12 January",
  difficulty: 2,
  daily: "2027-01-12",
} satisfies ContentMeta;

export const content = {
  plaintext: "write it down now; by supper you will remember it differently.",
  shift: 14,
} satisfies Content;
