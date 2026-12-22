import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-09-12",
  title: "Daily cipher, 12 September",
  difficulty: 5,
  daily: "2027-09-12",
} satisfies ContentMeta;

export const content = {
  plaintext: "a new pair of glasses can change what a witness thinks he saw",
  given: ["c", "f", "g", "i", "o", "r"],
} satisfies Content;
