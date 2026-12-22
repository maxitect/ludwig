import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-02-14",
  title: "Daily cipher, 14 February",
  difficulty: 5,
  daily: "2027-02-14",
} satisfies ContentMeta;

export const content = {
  plaintext: "she knew the colour of the car before we had said a word about it",
  given: ["e", "i", "k", "o", "s"],
} satisfies Content;
