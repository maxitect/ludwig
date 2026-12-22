import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-01-17",
  title: "Daily cipher, 17 January",
  difficulty: 5,
  daily: "2027-01-17",
} satisfies ContentMeta;

export const content = {
  plaintext: "what is missing from the shelf matters more than what remains",
  given: ["f", "g", "i", "o", "w"],
} satisfies Content;
