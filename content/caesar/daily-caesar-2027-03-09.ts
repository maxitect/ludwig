import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-03-09",
  title: "Daily cipher, 9 March",
  difficulty: 2,
  daily: "2027-03-09",
} satisfies ContentMeta;

export const content = {
  plaintext: "somewhere in this house is a pen that matches that note.",
  shift: 12,
} satisfies Content;
