import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-06-19",
  title: "Daily cipher, 19 June",
  difficulty: 4,
  daily: "2027-06-19",
} satisfies ContentMeta;

export const content = {
  plaintext: "every good story has a beginning that somebody would rather skip",
  given: ["b", "e", "k", "l", "o", "p", "u", "w"],
} satisfies Content;
