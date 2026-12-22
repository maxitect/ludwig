import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-01-10",
  title: "Daily cipher, 10 January",
  difficulty: 5,
  daily: "2027-01-10",
} satisfies ContentMeta;

export const content = {
  plaintext: "he says he took the last train but his shoes are still dry",
  given: ["b", "d", "n", "o", "y"],
} satisfies Content;
