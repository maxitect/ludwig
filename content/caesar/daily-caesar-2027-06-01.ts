import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-06-01",
  title: "Daily cipher, 1 June",
  difficulty: 2,
  daily: "2027-06-01",
} satisfies ContentMeta;

export const content = {
  plaintext: "an early riser sees more than a late sleeper will ever believe.",
  shift: 8,
} satisfies Content;
