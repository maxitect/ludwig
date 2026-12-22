import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-10-11",
  title: "Daily cipher, 11 October",
  difficulty: 1,
  daily: "2027-10-11",
} satisfies ContentMeta;

export const content = {
  plaintext: "if you want the truth about a man, ask whoever cuts his hair.",
  shift: 24,
} satisfies Content;
