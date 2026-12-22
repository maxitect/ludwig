import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-03-21",
  title: "Daily cipher, 21 March",
  difficulty: 5,
  daily: "2027-03-21",
} satisfies ContentMeta;

export const content = {
  plaintext: "he signed for the package with the name of a man who moved away",
  given: ["c", "g", "k", "p", "r", "v"],
} satisfies Content;
