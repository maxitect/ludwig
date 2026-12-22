import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-02-08",
  title: "Daily cipher, 8 February",
  difficulty: 1,
  daily: "2027-02-08",
} satisfies ContentMeta;

export const content = {
  plaintext: "drink your tea while it is hot; the facts will keep.",
  shift: 2,
} satisfies Content;
