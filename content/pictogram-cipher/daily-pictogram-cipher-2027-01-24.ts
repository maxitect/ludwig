import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-01-24",
  title: "Daily cipher, 24 January",
  difficulty: 5,
  daily: "2027-01-24",
} satisfies ContentMeta;

export const content = {
  plaintext: "the wet umbrella in the hall was not there when we called before",
  given: ["b", "c", "f", "i", "o", "s"],
} satisfies Content;
