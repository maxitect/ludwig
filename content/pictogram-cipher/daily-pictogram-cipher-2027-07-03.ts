import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-07-03",
  title: "Daily cipher, 3 July",
  difficulty: 4,
  daily: "2027-07-03",
} satisfies ContentMeta;

export const content = {
  plaintext: "the drawer was forced by someone who already had the key to it",
  given: ["a", "b", "c", "e", "f", "i", "k", "m", "s", "y"],
} satisfies Content;
