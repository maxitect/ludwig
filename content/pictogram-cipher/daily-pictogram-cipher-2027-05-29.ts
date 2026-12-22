import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-05-29",
  title: "Daily cipher, 29 May",
  difficulty: 4,
  daily: "2027-05-29",
} satisfies ContentMeta;

export const content = {
  plaintext: "the twins gave the same answer but only one of them was blushing",
  given: ["e", "f", "g", "n", "s", "t", "v"],
} satisfies Content;
