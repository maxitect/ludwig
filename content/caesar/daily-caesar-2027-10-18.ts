import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-10-18",
  title: "Daily cipher, 18 October",
  difficulty: 1,
  daily: "2027-10-18",
} satisfies ContentMeta;

export const content = {
  plaintext: "she spoke of him in the past tense before anyone had found him.",
  shift: 5,
} satisfies Content;
