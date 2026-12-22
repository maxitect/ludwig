import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-11-15",
  title: "Daily cipher, 15 November",
  difficulty: 1,
  daily: "2027-11-15",
} satisfies ContentMeta;

export const content = {
  plaintext: "the person who suggests searching elsewhere may know what is here.",
  shift: 4,
} satisfies Content;
