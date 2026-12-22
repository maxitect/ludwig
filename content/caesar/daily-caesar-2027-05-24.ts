import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/caesar/schema";

export const meta = {
  slug: "daily-caesar-2027-05-24",
  title: "Daily cipher, 24 May",
  difficulty: 1,
  daily: "2027-05-24",
} satisfies ContentMeta;

export const content = {
  plaintext: "hats off indoors, eyes open everywhere, and mouth shut until asked.",
  shift: 3,
} satisfies Content;
