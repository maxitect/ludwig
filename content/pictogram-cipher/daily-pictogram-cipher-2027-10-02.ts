import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-10-02",
  title: "Daily cipher, 2 October",
  difficulty: 4,
  daily: "2027-10-02",
} satisfies ContentMeta;

export const content = {
  plaintext: "if you find the note too easily then it was meant to be found",
  given: ["b", "e", "o", "t", "u", "w", "y"],
} satisfies Content;
