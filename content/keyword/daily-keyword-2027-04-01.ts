import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/keyword/schema";

export const meta = {
  slug: "daily-keyword-2027-04-01",
  title: "Daily cipher, 1 April",
  difficulty: 3,
  daily: "2027-04-01",
} satisfies ContentMeta;

export const content = {
  plaintext: "the bus timetable was changed in march, and nobody told our suspect.",
  keyword: "marmalade",
} satisfies Content;
