import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-07-05",
  title: "Daily cipher, 5 July",
  difficulty: 1,
  daily: "2027-07-05",
} satisfies ContentMeta;

export const content = {
  plaintext: "ask the child what she drew that day and then study it closely.",
  shift: 25,
} satisfies Content;
