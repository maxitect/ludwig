import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-05-10",
  title: "Daily cipher, 10 May",
  difficulty: 1,
  daily: "2027-05-10",
} satisfies ContentMeta;

export const content = {
  plaintext: "there is more to learn from a queue at the post office than you think.",
  shift: 3,
} satisfies Content;
