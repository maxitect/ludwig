import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/keyword/schema";

export const meta = {
  slug: "daily-keyword-2027-10-01",
  title: "Daily cipher, 1 October",
  difficulty: 4,
  daily: "2027-10-01",
} satisfies ContentMeta;

export const content = {
  plaintext: "a fresh pot of coffee at midnight means somebody expected to be up late.",
  keyword: "mystery",
} satisfies Content;
