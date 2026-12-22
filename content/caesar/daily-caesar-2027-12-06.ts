import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-12-06",
  title: "Daily cipher, 6 December",
  difficulty: 1,
  daily: "2027-12-06",
} satisfies ContentMeta;

export const content = {
  plaintext: "if you cannot sleep on a problem, take it out for a brisk walk.",
  shift: 23,
} satisfies Content;
