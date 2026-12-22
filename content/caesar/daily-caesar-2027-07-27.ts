import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-07-27",
  title: "Daily cipher, 27 July",
  difficulty: 2,
  daily: "2027-07-27",
} satisfies ContentMeta;

export const content = {
  plaintext: "they swept the floor but forgot the top of the door frame.",
  shift: 13,
} satisfies Content;
