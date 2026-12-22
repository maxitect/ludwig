import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-01-09",
  title: "Daily cipher, 9 January",
  difficulty: 4,
  daily: "2027-01-09",
} satisfies ContentMeta;

export const content = {
  plaintext: "there is always one neighbour who knows when the milk goes in",
  given: ["a", "e", "h", "l", "m", "n", "w"],
} satisfies Content;
