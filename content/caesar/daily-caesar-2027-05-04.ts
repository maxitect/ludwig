import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-05-04",
  title: "Daily cipher, 4 May",
  difficulty: 2,
  daily: "2027-05-04",
} satisfies ContentMeta;

export const content = {
  plaintext: "that gate takes two people to shut it, so one of them is lying.",
  shift: 10,
} satisfies Content;
