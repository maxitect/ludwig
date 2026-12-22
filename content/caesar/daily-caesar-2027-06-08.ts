import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-06-08",
  title: "Daily cipher, 8 June",
  difficulty: 2,
  daily: "2027-06-08",
} satisfies ContentMeta;

export const content = {
  plaintext: "do not trust a confession that arrives with its own timetable.",
  shift: 6,
} satisfies Content;
