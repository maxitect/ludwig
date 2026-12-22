import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-07-20",
  title: "Daily cipher, 20 July",
  difficulty: 2,
  daily: "2027-07-20",
} satisfies ContentMeta;

export const content = {
  plaintext: "sit on the low chair and let them think they are winning.",
  shift: 11,
} satisfies Content;
