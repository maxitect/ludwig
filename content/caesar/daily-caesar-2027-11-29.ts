import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-11-29",
  title: "Daily cipher, 29 November",
  difficulty: 1,
  daily: "2027-11-29",
} satisfies ContentMeta;

export const content = {
  plaintext: "a village fete is a fine place to watch people not speaking.",
  shift: 23,
} satisfies Content;
