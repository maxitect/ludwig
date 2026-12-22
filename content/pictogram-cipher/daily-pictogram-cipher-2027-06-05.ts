import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-06-05",
  title: "Daily cipher, 5 June",
  difficulty: 4,
  daily: "2027-06-05",
} satisfies ContentMeta;

export const content = {
  plaintext: "a neat pile of ash tells you the paper was burned one sheet at a time",
  given: ["a", "b", "d", "e", "f", "r", "u", "w"],
} satisfies Content;
