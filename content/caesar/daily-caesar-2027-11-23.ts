import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-11-23",
  title: "Daily cipher, 23 November",
  difficulty: 2,
  daily: "2027-11-23",
} satisfies ContentMeta;

export const content = {
  plaintext: "there is a moment when everyone looks away, so keep looking.",
  shift: 10,
} satisfies Content;
