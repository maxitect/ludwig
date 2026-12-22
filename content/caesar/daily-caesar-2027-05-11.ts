import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-05-11",
  title: "Daily cipher, 11 May",
  difficulty: 2,
  daily: "2027-05-11",
} satisfies ContentMeta;

export const content = {
  plaintext: "she called it a misunderstanding before anyone had accused her.",
  shift: 7,
} satisfies Content;
