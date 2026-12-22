import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-01-26",
  title: "Daily cipher, 26 January",
  difficulty: 2,
  daily: "2027-01-26",
} satisfies ContentMeta;

export const content = {
  plaintext: "a clean pair of boots on a wet day deserves a question.",
  shift: 12,
} satisfies Content;
