import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-01-19",
  title: "Daily cipher, 19 January",
  difficulty: 2,
  daily: "2027-01-19",
} satisfies ContentMeta;

export const content = {
  plaintext: "some people confess to small things so you will stop looking.",
  shift: 7,
} satisfies Content;
