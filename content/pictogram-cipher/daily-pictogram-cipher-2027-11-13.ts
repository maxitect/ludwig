import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-11-13",
  title: "Daily cipher, 13 November",
  difficulty: 4,
  daily: "2027-11-13",
} satisfies ContentMeta;

export const content = {
  plaintext: "the woman who sells the papers saw him come by twice that morning",
  given: ["b", "c", "e", "h", "i", "w", "y"],
} satisfies Content;
