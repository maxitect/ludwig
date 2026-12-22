import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-06-21",
  title: "Daily cipher, 21 June",
  difficulty: 1,
  daily: "2027-06-21",
} satisfies ContentMeta;

export const content = {
  plaintext: "a small lie about a small thing is where you should start digging.",
  shift: 4,
} satisfies Content;
