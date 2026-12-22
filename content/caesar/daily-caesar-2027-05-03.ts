import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-05-03",
  title: "Daily cipher, 3 May",
  difficulty: 1,
  daily: "2027-05-03",
} satisfies ContentMeta;

export const content = {
  plaintext: "the butcher remembers who ordered extra on the day in question.",
  shift: 21,
} satisfies Content;
