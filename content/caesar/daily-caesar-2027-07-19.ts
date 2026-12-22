import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-07-19",
  title: "Daily cipher, 19 July",
  difficulty: 1,
  daily: "2027-07-19",
} satisfies ContentMeta;

export const content = {
  plaintext: "a cold grate on a freezing night means the house stood empty.",
  shift: 5,
} satisfies Content;
