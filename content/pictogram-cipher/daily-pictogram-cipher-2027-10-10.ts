import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-10-10",
  title: "Daily cipher, 10 October",
  difficulty: 5,
  daily: "2027-10-10",
} satisfies ContentMeta;

export const content = {
  plaintext: "a man in a hurry does not stop to put the hall mirror level",
  given: ["d", "i", "o", "s", "v"],
} satisfies Content;
