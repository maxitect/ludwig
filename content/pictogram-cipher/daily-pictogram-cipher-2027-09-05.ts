import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-09-05",
  title: "Daily cipher, 5 September",
  difficulty: 5,
  daily: "2027-09-05",
} satisfies ContentMeta;

export const content = {
  plaintext: "he remembers the rain but not a thing about the woman beside him",
  given: ["e", "g", "n", "r", "t"],
} satisfies Content;
