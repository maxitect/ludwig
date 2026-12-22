import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-02-06",
  title: "Daily cipher, 6 February",
  difficulty: 4,
  daily: "2027-02-06",
} satisfies ContentMeta;

export const content = {
  plaintext: "no one locks a shed that holds nothing but flower pots and twine",
  given: ["b", "c", "k", "l", "n", "o", "p"],
} satisfies Content;
