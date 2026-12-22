import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-08-23",
  title: "Daily cipher, 23 August",
  difficulty: 1,
  daily: "2027-08-23",
} satisfies ContentMeta;

export const content = {
  plaintext: "the quickest way through a lie is to let it run a little longer.",
  shift: 4,
} satisfies Content;
