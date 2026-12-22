import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2026-12-26",
  title: "Daily cipher, 26 December",
  difficulty: 4,
  daily: "2026-12-26",
} satisfies ContentMeta;

export const content = {
  plaintext: "the letter was sent from the same street where it was found",
  given: ["d", "e", "h", "i", "l", "n", "o", "t", "w"],
} satisfies Content;
