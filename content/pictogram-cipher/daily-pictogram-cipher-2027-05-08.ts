import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-05-08",
  title: "Daily cipher, 8 May",
  difficulty: 4,
  daily: "2027-05-08",
} satisfies ContentMeta;

export const content = {
  plaintext: "a note slid under the door is rarely asking anyone round to tea",
  given: ["a", "e", "h", "n", "o", "r", "t"],
} satisfies Content;
