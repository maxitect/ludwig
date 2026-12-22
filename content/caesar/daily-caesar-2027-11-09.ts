import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-11-09",
  title: "Daily cipher, 9 November",
  difficulty: 2,
  daily: "2027-11-09",
} satisfies ContentMeta;

export const content = {
  plaintext: "he grew roses for thirty years and then suddenly dug them up.",
  shift: 8,
} satisfies Content;
