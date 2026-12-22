import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-03-23",
  title: "Daily cipher, 23 March",
  difficulty: 2,
  daily: "2027-03-23",
} satisfies ContentMeta;

export const content = {
  plaintext: "keep your notebook dry and your opinions to yourself until friday.",
  shift: 18,
} satisfies Content;
