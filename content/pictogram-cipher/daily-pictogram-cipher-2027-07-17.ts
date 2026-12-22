import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-07-17",
  title: "Daily cipher, 17 July",
  difficulty: 4,
  daily: "2027-07-17",
} satisfies ContentMeta;

export const content = {
  plaintext: "the wind did not carry that chair right across to the far wall",
  given: ["a", "f", "h", "i", "l", "r", "t"],
} satisfies Content;
