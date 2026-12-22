import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-12-18",
  title: "Daily cipher, 18 December",
  difficulty: 4,
  daily: "2027-12-18",
} satisfies ContentMeta;

export const content = {
  plaintext: "a loose board is the oldest and worst hiding place of all",
  given: ["a", "c", "f", "g", "h", "n", "o", "p"],
} satisfies Content;
