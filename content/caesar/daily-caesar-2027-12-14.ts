import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-12-14",
  title: "Daily cipher, 14 December",
  difficulty: 2,
  daily: "2027-12-14",
} satisfies ContentMeta;

export const content = {
  plaintext: "save your cleverness for the report and take your manners inside.",
  shift: 17,
} satisfies Content;
