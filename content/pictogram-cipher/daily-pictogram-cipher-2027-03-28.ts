import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-03-28",
  title: "Daily cipher, 28 March",
  difficulty: 5,
  daily: "2027-03-28",
} satisfies ContentMeta;

export const content = {
  plaintext: "a tidy room can hide more than a dirty one if you know where to look",
  given: ["c", "f", "k", "l", "u"],
} satisfies Content;
