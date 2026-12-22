import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-10-19",
  title: "Daily cipher, 19 October",
  difficulty: 2,
  daily: "2027-10-19",
} satisfies ContentMeta;

export const content = {
  plaintext: "a clever alibi usually falls apart over something very dull.",
  shift: 8,
} satisfies Content;
