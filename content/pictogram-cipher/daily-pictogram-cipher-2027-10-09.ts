import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-10-09",
  title: "Daily cipher, 9 October",
  difficulty: 4,
  daily: "2027-10-09",
} satisfies ContentMeta;

export const content = {
  plaintext: "she gave a little too much thought to where she had left her gloves",
  given: ["c", "d", "e", "f", "h", "m", "v"],
} satisfies Content;
