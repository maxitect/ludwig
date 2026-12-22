import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-01-31",
  title: "Daily cipher, 31 January",
  difficulty: 5,
  daily: "2027-01-31",
} satisfies ContentMeta;

export const content = {
  plaintext: "all the curtains were drawn although the sun had been up for hours",
  given: ["b", "f", "o", "p", "w"],
} satisfies Content;
