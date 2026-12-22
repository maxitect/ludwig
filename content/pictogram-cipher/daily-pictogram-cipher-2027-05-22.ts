import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-05-22",
  title: "Daily cipher, 22 May",
  difficulty: 4,
  daily: "2027-05-22",
} satisfies ContentMeta;

export const content = {
  plaintext: "there is soot on the sill although nobody has lit a fire since the spring",
  given: ["d", "e", "f", "h", "i", "o", "r"],
} satisfies Content;
