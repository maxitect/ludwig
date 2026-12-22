import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-09-27",
  title: "Daily cipher, 27 September",
  difficulty: 1,
  daily: "2027-09-27",
} satisfies ContentMeta;

export const content = {
  plaintext: "somebody oiled this hinge so they could come and go unheard.",
  shift: 22,
} satisfies Content;
