import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-01-25",
  title: "Daily cipher, 25 January",
  difficulty: 1,
  daily: "2027-01-25",
} satisfies ContentMeta;

export const content = {
  plaintext: "count the teacups before you count the suspects.",
  shift: 4,
} satisfies Content;
