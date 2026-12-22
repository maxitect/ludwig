import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-07-10",
  title: "Daily cipher, 10 July",
  difficulty: 4,
  daily: "2027-07-10",
} satisfies ContentMeta;

export const content = {
  plaintext: "one odd sock in the hedge is not much but it is where we begin",
  given: ["b", "e", "h", "i", "m", "n", "u"],
} satisfies Content;
