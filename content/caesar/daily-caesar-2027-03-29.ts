import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-03-29",
  title: "Daily cipher, 29 March",
  difficulty: 1,
  daily: "2027-03-29",
} satisfies ContentMeta;

export const content = {
  plaintext: "the spare key was under the pot, as every burglar in the county knows.",
  shift: 4,
} satisfies Content;
