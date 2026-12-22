import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-02-09",
  title: "Daily cipher, 9 February",
  difficulty: 2,
  daily: "2027-02-09",
} satisfies ContentMeta;

export const content = {
  plaintext: "whoever tidied the study knew exactly which things to put away.",
  shift: 7,
} satisfies Content;
