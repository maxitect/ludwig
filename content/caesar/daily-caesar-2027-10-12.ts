import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-10-12",
  title: "Daily cipher, 12 October",
  difficulty: 2,
  daily: "2027-10-12",
} satisfies ContentMeta;

export const content = {
  plaintext: "my pockets are full of string and my head is full of loose ends.",
  shift: 19,
} satisfies Content;
