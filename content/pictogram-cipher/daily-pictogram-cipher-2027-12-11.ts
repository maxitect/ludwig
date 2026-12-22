import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-12-11",
  title: "Daily cipher, 11 December",
  difficulty: 4,
  daily: "2027-12-11",
} satisfies ContentMeta;

export const content = {
  plaintext: "if you sit quietly in a kitchen someone will soon start to talk",
  given: ["c", "f", "h", "i", "k", "t", "u", "w", "y"],
} satisfies Content;
