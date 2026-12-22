import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-02-13",
  title: "Daily cipher, 13 February",
  difficulty: 4,
  daily: "2027-02-13",
} satisfies ContentMeta;

export const content = {
  plaintext: "a ladder against the wall does not prove that anyone climbed it",
  given: ["a", "e", "m", "p", "r", "v", "w"],
} satisfies Content;
