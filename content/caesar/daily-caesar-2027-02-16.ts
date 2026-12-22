import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-02-16",
  title: "Daily cipher, 16 February",
  difficulty: 2,
  daily: "2027-02-16",
} satisfies ContentMeta;

export const content = {
  plaintext: "she was not asked about the garden, yet she brought it up twice.",
  shift: 14,
} satisfies Content;
