import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-08-14",
  title: "Daily cipher, 14 August",
  difficulty: 4,
  daily: "2027-08-14",
} satisfies ContentMeta;

export const content = {
  plaintext: "he left the radio playing so that we would think he was at home",
  given: ["e", "g", "h", "m", "n", "p", "r", "s", "w", "y"],
} satisfies Content;
