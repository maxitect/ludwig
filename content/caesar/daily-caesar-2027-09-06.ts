import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-09-06",
  title: "Daily cipher, 6 September",
  difficulty: 1,
  daily: "2027-09-06",
} satisfies ContentMeta;

export const content = {
  plaintext: "he has been very careful, and care of that sort leaves a shine.",
  shift: 5,
} satisfies Content;
