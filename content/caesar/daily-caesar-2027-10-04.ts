import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-10-04",
  title: "Daily cipher, 4 October",
  difficulty: 1,
  daily: "2027-10-04",
} satisfies ContentMeta;

export const content = {
  plaintext: "the answer was in the visitors' book all along, between two blots.",
  shift: 4,
} satisfies Content;
