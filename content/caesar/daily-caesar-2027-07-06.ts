import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-07-06",
  title: "Daily cipher, 6 July",
  difficulty: 2,
  daily: "2027-07-06",
} satisfies ContentMeta;

export const content = {
  plaintext: "he left in such a hurry that he stopped to lock both windows.",
  shift: 19,
} satisfies Content;
