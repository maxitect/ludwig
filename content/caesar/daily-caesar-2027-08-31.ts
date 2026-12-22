import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-08-31",
  title: "Daily cipher, 31 August",
  difficulty: 2,
  daily: "2027-08-31",
} satisfies ContentMeta;

export const content = {
  plaintext: "it was a quiet village, which only means they were good at it.",
  shift: 10,
} satisfies Content;
