import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-06-22",
  title: "Daily cipher, 22 June",
  difficulty: 2,
  daily: "2027-06-22",
} satisfies ContentMeta;

export const content = {
  plaintext: "the paint was still tacky where no one claimed to have been.",
  shift: 8,
} satisfies Content;
