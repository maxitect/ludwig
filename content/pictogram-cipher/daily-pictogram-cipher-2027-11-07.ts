import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-11-07",
  title: "Daily cipher, 7 November",
  difficulty: 5,
  daily: "2027-11-07",
} satisfies ContentMeta;

export const content = {
  plaintext: "he says he sleeps soundly yet he knew what time the lorry passed",
  given: ["e", "i", "m", "r", "s"],
} satisfies Content;
