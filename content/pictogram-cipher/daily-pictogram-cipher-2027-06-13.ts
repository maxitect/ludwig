import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-06-13",
  title: "Daily cipher, 13 June",
  difficulty: 5,
  daily: "2027-06-13",
} satisfies ContentMeta;

export const content = {
  plaintext: "the roof is dry under that box so it was there before the rain",
  given: ["d", "f", "n", "u", "w", "x"],
} satisfies Content;
