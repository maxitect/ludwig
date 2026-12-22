import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-09-18",
  title: "Daily cipher, 18 September",
  difficulty: 4,
  daily: "2027-09-18",
} satisfies ContentMeta;

export const content = {
  plaintext: "the plant by the door had been turned so that the label faced away",
  given: ["a", "c", "e", "f", "o", "s", "t"],
} satisfies Content;
