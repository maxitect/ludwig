import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-10-03",
  title: "Daily cipher, 3 October",
  difficulty: 5,
  daily: "2027-10-03",
} satisfies ContentMeta;

export const content = {
  plaintext: "a man who hates the cold does not take a winter walk without a reason",
  given: ["a", "c", "l", "m", "r"],
} satisfies Content;
