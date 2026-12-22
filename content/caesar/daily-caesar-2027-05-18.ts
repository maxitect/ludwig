import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-05-18",
  title: "Daily cipher, 18 May",
  difficulty: 2,
  daily: "2027-05-18",
} satisfies ContentMeta;

export const content = {
  plaintext: "whistle if you must, but leave the fingerprints where you found them.",
  shift: 12,
} satisfies Content;
