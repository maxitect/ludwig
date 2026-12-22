import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-03-08",
  title: "Daily cipher, 8 March",
  difficulty: 1,
  daily: "2027-03-08",
} satisfies ContentMeta;

export const content = {
  plaintext: "the simplest explanation deserves a polite but thorough search.",
  shift: 1,
} satisfies Content;
