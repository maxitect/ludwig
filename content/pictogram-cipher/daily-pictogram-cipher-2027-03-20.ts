import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-03-20",
  title: "Daily cipher, 20 March",
  difficulty: 4,
  daily: "2027-03-20",
} satisfies ContentMeta;

export const content = {
  plaintext: "there was sand in his shoes and we are a long way from the sea",
  given: ["a", "d", "e", "f", "g", "l", "y"],
} satisfies Content;
