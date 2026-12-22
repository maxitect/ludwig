import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-09-19",
  title: "Daily cipher, 19 September",
  difficulty: 5,
  daily: "2027-09-19",
} satisfies ContentMeta;

export const content = {
  plaintext: "every house has one board that creaks and the family steps over it",
  given: ["b", "c", "f", "l", "m", "n", "p", "y"],
} satisfies Content;
