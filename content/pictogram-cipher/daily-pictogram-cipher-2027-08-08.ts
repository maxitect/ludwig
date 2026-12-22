import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-08-08",
  title: "Daily cipher, 8 August",
  difficulty: 5,
  daily: "2027-08-08",
} satisfies ContentMeta;

export const content = {
  plaintext: "there was a smell of burnt toast long after breakfast was over",
  given: ["a", "g", "m", "n", "w"],
} satisfies Content;
