import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-08-02",
  title: "Daily cipher, 2 August",
  difficulty: 1,
  daily: "2027-08-02",
} satisfies ContentMeta;

export const content = {
  plaintext: "suspicion is cheap; a date and a signature are worth the money.",
  shift: 5,
} satisfies Content;
