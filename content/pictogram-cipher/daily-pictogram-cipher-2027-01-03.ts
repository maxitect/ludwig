import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-01-03",
  title: "Daily cipher, 3 January",
  difficulty: 5,
  daily: "2027-01-03",
} satisfies ContentMeta;

export const content = {
  plaintext: "the back gate was open and the garden path had been swept",
  given: ["a", "c", "e", "g", "k"],
} satisfies Content;
