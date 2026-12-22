import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-06-14",
  title: "Daily cipher, 14 June",
  difficulty: 1,
  daily: "2027-06-14",
} satisfies ContentMeta;

export const content = {
  plaintext: "boil the facts down and see what is left at the bottom of the pan.",
  shift: 3,
} satisfies Content;
