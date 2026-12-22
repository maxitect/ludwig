import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-07-31",
  title: "Daily cipher, 31 July",
  difficulty: 4,
  daily: "2027-07-31",
} satisfies ContentMeta;

export const content = {
  plaintext: "a map with no marks on it may have been bought as a spare",
  given: ["a", "e", "i", "t", "u", "v", "y"],
} satisfies Content;
