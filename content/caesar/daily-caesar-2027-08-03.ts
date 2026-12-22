import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-08-03",
  title: "Daily cipher, 3 August",
  difficulty: 2,
  daily: "2027-08-03",
} satisfies ContentMeta;

export const content = {
  plaintext: "he polished the brass plate every day but never saw it was misspelt.",
  shift: 10,
} satisfies Content;
