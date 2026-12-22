import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-09-07",
  title: "Daily cipher, 7 September",
  difficulty: 2,
  daily: "2027-09-07",
} satisfies ContentMeta;

export const content = {
  plaintext: "whoever wound the hall clock did it with their left hand.",
  shift: 6,
} satisfies Content;
