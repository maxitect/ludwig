import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-06-07",
  title: "Daily cipher, 7 June",
  difficulty: 1,
  daily: "2027-06-07",
} satisfies ContentMeta;

export const content = {
  plaintext: "the man at number twelve washes his car whether it needs it or not.",
  shift: 4,
} satisfies Content;
