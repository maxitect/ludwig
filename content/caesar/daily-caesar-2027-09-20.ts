import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-09-20",
  title: "Daily cipher, 20 September",
  difficulty: 1,
  daily: "2027-09-20",
} satisfies ContentMeta;

export const content = {
  plaintext: "the new curtains went up the same week the floorboards did.",
  shift: 22,
} satisfies Content;
