import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-03-13",
  title: "Daily cipher, 13 March",
  difficulty: 4,
  daily: "2027-03-13",
} satisfies ContentMeta;

export const content = {
  plaintext: "the soap in the bathroom was still wet when we came up the stairs",
  given: ["c", "e", "l", "m", "p", "t", "u"],
} satisfies Content;
