import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-10-31",
  title: "Daily cipher, 31 October",
  difficulty: 5,
  daily: "2027-10-31",
} satisfies ContentMeta;

export const content = {
  plaintext: "they came by the field path so that no one on the road would see",
  given: ["b", "c", "m", "p", "r", "u"],
} satisfies Content;
