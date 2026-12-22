import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-11-27",
  title: "Daily cipher, 27 November",
  difficulty: 4,
  daily: "2027-11-27",
} satisfies ContentMeta;

export const content = {
  plaintext: "we have looked in every place but the one he asked us not to",
  given: ["b", "c", "e", "i", "l", "o", "p", "s", "w"],
} satisfies Content;
