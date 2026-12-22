import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-09-14",
  title: "Daily cipher, 14 September",
  difficulty: 2,
  daily: "2027-09-14",
} satisfies ContentMeta;

export const content = {
  plaintext: "never mind what he meant; write down exactly what he said.",
  shift: 13,
} satisfies Content;
