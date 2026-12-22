import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-11-08",
  title: "Daily cipher, 8 November",
  difficulty: 1,
  daily: "2027-11-08",
} satisfies ContentMeta;

export const content = {
  plaintext: "an odd number of wine glasses is worth a moment of your time.",
  shift: 3,
} satisfies Content;
