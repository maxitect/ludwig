import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-01-11",
  title: "Daily cipher, 11 January",
  difficulty: 1,
  daily: "2027-01-11",
} satisfies ContentMeta;

export const content = {
  plaintext: "never trust a tidy desk on the morning after a burglary.",
  shift: 23,
} satisfies Content;
