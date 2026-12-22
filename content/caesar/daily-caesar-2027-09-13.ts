import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-09-13",
  title: "Daily cipher, 13 September",
  difficulty: 1,
  daily: "2027-09-13",
} satisfies ContentMeta;

export const content = {
  plaintext: "i like a suspect who argues, since silence gives me little to do.",
  shift: 1,
} satisfies Content;
