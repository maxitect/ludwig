import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-07-12",
  title: "Daily cipher, 12 July",
  difficulty: 1,
  daily: "2027-07-12",
} satisfies ContentMeta;

export const content = {
  plaintext: "the postman has no motive, which makes him a splendid witness.",
  shift: 1,
} satisfies Content;
