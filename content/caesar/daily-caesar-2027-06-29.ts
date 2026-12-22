import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-06-29",
  title: "Daily cipher, 29 June",
  difficulty: 2,
  daily: "2027-06-29",
} satisfies ContentMeta;

export const content = {
  plaintext: "we have a name, a motive and no earthly idea how it was done.",
  shift: 9,
} satisfies Content;
