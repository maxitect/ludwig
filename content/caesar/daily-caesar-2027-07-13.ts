import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-07-13",
  title: "Daily cipher, 13 July",
  difficulty: 2,
  daily: "2027-07-13",
} satisfies ContentMeta;

export const content = {
  plaintext: "if it looks staged, ask who the audience was supposed to be.",
  shift: 16,
} satisfies Content;
