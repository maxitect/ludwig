import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-08-17",
  title: "Daily cipher, 17 August",
  difficulty: 2,
  daily: "2027-08-17",
} satisfies ContentMeta;

export const content = {
  plaintext: "a friend of the family turns up in every other sentence.",
  shift: 9,
} satisfies Content;
