import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-03-07",
  title: "Daily cipher, 7 March",
  difficulty: 5,
  daily: "2027-03-07",
} satisfies ContentMeta;

export const content = {
  plaintext: "a child will often tell you what the grown ups took care to hide",
  given: ["g", "n", "p", "r", "s"],
} satisfies Content;
