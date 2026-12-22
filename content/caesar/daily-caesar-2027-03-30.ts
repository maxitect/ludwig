import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-03-30",
  title: "Daily cipher, 30 March",
  difficulty: 2,
  daily: "2027-03-30",
} satisfies ContentMeta;

export const content = {
  plaintext: "a polite man with an umbrella can walk into almost anywhere.",
  shift: 7,
} satisfies Content;
