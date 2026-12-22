import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-05-25",
  title: "Daily cipher, 25 May",
  difficulty: 2,
  daily: "2027-05-25",
} satisfies ContentMeta;

export const content = {
  plaintext: "good news for the suspect is seldom an accident on a weekday.",
  shift: 11,
} satisfies Content;
