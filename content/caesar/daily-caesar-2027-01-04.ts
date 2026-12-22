import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-01-04",
  title: "Daily cipher, 4 January",
  difficulty: 1,
  daily: "2027-01-04",
} satisfies ContentMeta;

export const content = {
  plaintext: "a muddy boot by a clean mat tells you which door was used.",
  shift: 4,
} satisfies Content;
