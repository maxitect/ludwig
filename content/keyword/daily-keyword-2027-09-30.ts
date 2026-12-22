import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/keyword/schema";

export const meta = {
  slug: "daily-keyword-2027-09-30",
  title: "Daily cipher, 30 September",
  difficulty: 3,
  daily: "2027-09-30",
} satisfies ContentMeta;

export const content = {
  plaintext: "the hotel returned his umbrella, though he told us that he had never stayed there.",
  keyword: "umbrella",
} satisfies Content;
