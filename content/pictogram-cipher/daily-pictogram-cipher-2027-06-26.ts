import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-06-26",
  title: "Daily cipher, 26 June",
  difficulty: 4,
  daily: "2027-06-26",
} satisfies ContentMeta;

export const content = {
  plaintext: "a window left open in winter is worth a polite question or two",
  given: ["a", "f", "i", "l", "o", "p", "q"],
} satisfies Content;
