import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-08-16",
  title: "Daily cipher, 16 August",
  difficulty: 1,
  daily: "2027-08-16",
} satisfies ContentMeta;

export const content = {
  plaintext: "when a house smells of bleach, ask politely who has been cleaning.",
  shift: 25,
} satisfies Content;
