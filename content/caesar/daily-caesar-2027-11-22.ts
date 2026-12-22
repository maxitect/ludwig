import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-11-22",
  title: "Daily cipher, 22 November",
  difficulty: 1,
  daily: "2027-11-22",
} satisfies ContentMeta;

export const content = {
  plaintext: "do not mention the knife and see who is first to mention it.",
  shift: 25,
} satisfies Content;
