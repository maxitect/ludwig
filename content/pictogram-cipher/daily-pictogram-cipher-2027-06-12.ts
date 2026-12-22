import type { ContentMeta } from "../../scripts/content-files";
import type { Content } from "../../src/puzzles/pictogram-cipher/schema";

export const meta = {
  slug: "daily-pictogram-cipher-2027-06-12",
  title: "Daily cipher, 12 June",
  difficulty: 4,
  daily: "2027-06-12",
} satisfies ContentMeta;

export const content = {
  plaintext: "listen for the word he keeps avoiding and then say it softly",
  given: ["e", "k", "l", "r", "t", "w", "y"],
} satisfies Content;
