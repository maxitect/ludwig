import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-08-01",
  title: "Daily cipher, 1 August",
  difficulty: 5,
  daily: "2027-08-01",
} satisfies ContentMeta;

export const content = {
  plaintext: "her shoes were dry but the hem of her coat was heavy with water",
  given: ["b", "c", "d", "f", "i", "m", "u"],
} satisfies Content;
