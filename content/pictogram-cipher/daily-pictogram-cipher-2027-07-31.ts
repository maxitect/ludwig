import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-07-31",
  title: "Daily cipher, 31 July",
  difficulty: 4,
  daily: "2027-07-31",
} satisfies ContentMeta;

export const content = {
  plaintext: "the river keeps a secret for a week and then it gives it back",
  given: ["b", "d", "e", "g", "n", "o", "p", "t", "w"],
} satisfies Content;
