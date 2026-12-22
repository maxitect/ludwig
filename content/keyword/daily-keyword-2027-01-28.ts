import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/keyword/schema";

export const meta = {
  slug: "daily-keyword-2027-01-28",
  title: "Daily cipher, 28 January",
  difficulty: 3,
  daily: "2027-01-28",
} satisfies ContentMeta;

export const content = {
  plaintext: "read the diary backwards and see which days were torn out for a reason.",
  keyword: "vicarage",
} satisfies Content;
