import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-07-26",
  title: "Daily cipher, 26 July",
  difficulty: 1,
  daily: "2027-07-26",
} satisfies ContentMeta;

export const content = {
  plaintext: "many a mystery has been solved by someone fetching the milk.",
  shift: 24,
} satisfies Content;
