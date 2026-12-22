import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-01-16",
  title: "Daily cipher, 16 January",
  difficulty: 4,
  daily: "2027-01-16",
} satisfies ContentMeta;

export const content = {
  plaintext: "look at the hands before you believe a word about the work",
  given: ["e", "f", "k", "n", "o", "s", "w"],
} satisfies Content;
