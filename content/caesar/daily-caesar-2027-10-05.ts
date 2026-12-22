import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-10-05",
  title: "Daily cipher, 5 October",
  difficulty: 2,
  daily: "2027-10-05",
} satisfies ContentMeta;

export const content = {
  plaintext: "there is always someone who noticed the van but not the driver.",
  shift: 19,
} satisfies Content;
