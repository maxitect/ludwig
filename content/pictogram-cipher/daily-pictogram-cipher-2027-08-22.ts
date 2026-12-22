import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-08-22",
  title: "Daily cipher, 22 August",
  difficulty: 5,
  daily: "2027-08-22",
} satisfies ContentMeta;

export const content = {
  plaintext: "they all heard the shot but not one of them went to see",
  given: ["b", "f", "l", "u", "w"],
} satisfies Content;
