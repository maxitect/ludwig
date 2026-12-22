import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-09-21",
  title: "Daily cipher, 21 September",
  difficulty: 2,
  daily: "2027-09-21",
} satisfies ContentMeta;

export const content = {
  plaintext: "an honest man forgets the date and is cross with himself for it.",
  shift: 18,
} satisfies Content;
