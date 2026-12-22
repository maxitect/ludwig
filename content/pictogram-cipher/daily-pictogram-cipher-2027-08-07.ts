import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-08-07",
  title: "Daily cipher, 7 August",
  difficulty: 4,
  daily: "2027-08-07",
} satisfies ContentMeta;

export const content = {
  plaintext: "a man who counts his change twice will remember what he paid for",
  given: ["a", "d", "e", "h", "i", "p", "s"],
} satisfies Content;
